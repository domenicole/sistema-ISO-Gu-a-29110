// Mapa de una familia (M1, RF-03): grupos por tipo, relaciones según `normasVinculadas`
// y posiciones de cada recuadro. Todo sale de los datos: nada está escrito para 29110.
//
// Dibujo: una franja por capítulo, con su nombre en una columna a la izquierda, y las
// normas centradas en filas. Las líneas son ortogonales con esquinas redondeadas: bajan
// del recuadro de origen a un carril propio en el pasillo de abajo, cruzan en horizontal
// y, si tienen que saltar filas, bajan por un hueco libre entre recuadros, así nunca
// pasan por detrás de otra norma ni parten del mismo punto que otra línea.
import { agruparPorTipo } from "./biblioteca";
import type { Norma } from "./contenido";

/** Medidas del dibujo en unidades del SVG. */
export const MEDIDAS = {
  anchoNodo: 208,
  altoNodo: 76,
  separacionX: 36,
  /** Pasillo entre filas del mismo capítulo, por donde cruzan las líneas. */
  separacionY: 56,
  porFila: 4,
  /** Columna de la izquierda con el nombre del capítulo. */
  anchoEtiqueta: 160,
  /** Relleno superior e inferior de la franja de cada capítulo. */
  cabecera: 20,
  pie: 28,
  /** Espacio libre entre franjas, que también usan las líneas. */
  entreGrupos: 24,
  /** Distancia del borde del dibujo a las franjas. */
  borde: 8,
  /** Distancia de la columna de etiquetas a los recuadros y del último recuadro al borde. */
  margen: 24,
  /** Radio de las esquinas de las líneas. */
  radio: 8,
  /** Separación mínima entre una línea vertical y un recuadro. */
  holgura: 10,
  /** Caracteres por línea dentro de un recuadro. */
  caracteresCodigo: 25,
  caracteresTitulo: 28,
} as const;

export interface NodoMapa<T extends Norma = Norma> {
  norma: T;
  x: number;
  y: number;
  /** Título partido en líneas cortas para el recuadro. */
  lineas: string[];
  codigo: string;
  /** Slugs relacionados en ambos sentidos, sin repetir; incluye los que no están en el mapa. */
  relacionadas: string[];
}

export interface GrupoMapa<T extends Norma = Norma> {
  tipo: string;
  numero: number;
  y: number;
  alto: number;
  nodos: NodoMapa<T>[];
}

export interface RelacionMapa {
  origen: string;
  destino: string;
  /** Vértices de la línea, del origen al destino. */
  puntos: [number, number][];
  /** Trazo SVG (atributo d) de la línea, con las esquinas redondeadas. */
  trazo: string;
}

export interface Mapa<T extends Norma = Norma> {
  ancho: number;
  alto: number;
  /** Donde empiezan los recuadros: a la izquierda va la columna de etiquetas. */
  inicioNodos: number;
  grupos: GrupoMapa<T>[];
  relaciones: RelacionMapa[];
}

/**
 * Parte un texto en como mucho `lineas` líneas de `maximo` caracteres, por palabras.
 * Lo que no cabe se corta con «…».
 */
export function partirLineas(texto: string, maximo: number, lineas: number): string[] {
  const resultado: string[] = [];
  let resto = texto.trim().replace(/\s+/g, " ");
  while (resto && resultado.length < lineas) {
    if (resto.length <= maximo) {
      resultado.push(resto);
      return resultado;
    }
    const espacio = resto.lastIndexOf(" ", maximo);
    const fin = espacio > 0 ? espacio : maximo; // una palabra más larga que la línea se corta
    resultado.push(resto.slice(0, fin));
    resto = resto.slice(fin).trimStart();
  }
  if (resto && resultado.length > 0) {
    resultado[resultado.length - 1] = `${resultado.at(-1)!.slice(0, maximo - 1).trimEnd()}…`;
  }
  return resultado;
}

/** Trazo SVG que recorre los vértices con las esquinas redondeadas. */
export function trazoRedondeado(puntos: [number, number][], radio: number = MEDIDAS.radio): string {
  const p = puntos.filter((punto, i) => i === 0 || punto[0] !== puntos[i - 1][0] || punto[1] !== puntos[i - 1][1]);
  if (p.length === 0) return "";
  let d = `M ${p[0][0]} ${p[0][1]}`;
  for (let i = 1; i < p.length - 1; i++) {
    const [ax, ay] = p[i - 1];
    const [bx, by] = p[i];
    const [cx, cy] = p[i + 1];
    const entrada = Math.hypot(bx - ax, by - ay);
    const salida = Math.hypot(cx - bx, cy - by);
    const r = Math.min(radio, entrada / 2, salida / 2);
    if (r <= 0) {
      d += ` L ${bx} ${by}`;
      continue;
    }
    const x1 = bx - ((bx - ax) / entrada) * r;
    const y1 = by - ((by - ay) / entrada) * r;
    const x2 = bx + ((cx - bx) / salida) * r;
    const y2 = by + ((cy - by) / salida) * r;
    d += ` L ${redondear(x1)} ${redondear(y1)} Q ${bx} ${by} ${redondear(x2)} ${redondear(y2)}`;
  }
  const [ux, uy] = p.at(-1)!;
  return `${d} L ${ux} ${uy}`;
}

const redondear = (n: number) => Math.round(n * 10) / 10;

interface Fila<T extends Norma> {
  y: number;
  nodos: NodoMapa<T>[];
}

/** Un tramo horizontal de una línea que necesita su propio carril en un pasillo. */
interface Tramo {
  desde: number;
  hasta: number;
  y: number;
}

/** Plan de una línea antes de conocer carriles y puertos. */
interface Plan<T extends Norma> {
  a: NodoMapa<T>;
  b: NodoMapa<T>;
  tipo: "vecinos" | "misma-fila" | "abajo";
  /** Canal vertical libre, solo si la línea salta filas. */
  canal?: number;
  salida?: Puerto;
  llegada?: Puerto;
  tramos: Tramo[];
}

interface Puerto {
  x: number;
  y: number;
  /** Coordenada x del otro extremo, para ordenar los puertos sin cruces. */
  hacia: number;
}

/**
 * Mapa de las normas de una familia: un grupo por tipo en orden de lectura
 * (como capítulos), hasta `porFila` recuadros por fila, centrados, y una línea por cada
 * par de normas vinculadas (sin importar quién declara el vínculo ni repetirlo).
 */
export function construirMapa<T extends Norma>(normas: T[]): Mapa<T> {
  const m = MEDIDAS;
  const capitulos = agruparPorTipo(normas);
  // Tantas columnas como el grupo más grande, hasta `porFila`.
  const columnas = Math.min(m.porFila, Math.max(1, ...capitulos.map((grupo) => grupo.normas.length)));
  const paso = m.anchoNodo + m.separacionX;
  const inicioNodos = m.borde + m.anchoEtiqueta + m.margen;
  const anchoNodos = columnas * m.anchoNodo + (columnas - 1) * m.separacionX;

  // Vínculos en ambos sentidos: si A declara a B, B también se relaciona con A.
  const relacionadas = new Map<string, Set<string>>(normas.map((norma) => [norma.slug, new Set()]));
  for (const norma of normas) {
    for (const vinculada of norma.normasVinculadas) {
      if (vinculada === norma.slug) continue;
      relacionadas.get(norma.slug)!.add(vinculada);
      relacionadas.get(vinculada)?.add(norma.slug);
    }
  }

  let y = m.borde;
  const nodos = new Map<string, NodoMapa<T>>();
  const filas: Fila<T>[] = [];
  const filaDe = new Map<string, number>();
  const grupos = capitulos.map((capitulo, numero) => {
    const enFilas = Array.from({ length: Math.ceil(capitulo.normas.length / columnas) }, (_, f) =>
      capitulo.normas.slice(f * columnas, (f + 1) * columnas),
    );
    const alto = m.cabecera + enFilas.length * m.altoNodo + (enFilas.length - 1) * m.separacionY + m.pie;
    const grupo: GrupoMapa<T> = { tipo: capitulo.tipo, numero: numero + 1, y, alto, nodos: [] };
    enFilas.forEach((normasFila, f) => {
      const yFila = y + m.cabecera + f * (m.altoNodo + m.separacionY);
      // Centrada: una fila incompleta queda en medio del ancho disponible.
      const desplazamiento = ((columnas - normasFila.length) * paso) / 2;
      const fila: Fila<T> = { y: yFila, nodos: [] };
      for (const [i, norma] of normasFila.entries()) {
        const nodo: NodoMapa<T> = {
          norma,
          x: inicioNodos + desplazamiento + i * paso,
          y: yFila,
          codigo: partirLineas(norma.codigo, m.caracteresCodigo, 1)[0] ?? "",
          lineas: partirLineas(norma.titulo, m.caracteresTitulo, 2),
          relacionadas: [],
        };
        nodos.set(norma.slug, nodo);
        filaDe.set(norma.slug, filas.length);
        fila.nodos.push(nodo);
        grupo.nodos.push(nodo);
      }
      filas.push(fila);
    });
    y += alto + m.entreGrupos;
    return grupo;
  });
  const alto = grupos.length > 0 ? y - m.entreGrupos + m.borde : 0;
  const ancho = inicioNodos + anchoNodos + m.margen + m.borde;

  // Vínculos en el orden en que aparecen los recuadros; los que no están en el mapa, al final.
  const indice = new Map([...nodos.keys()].map((slug, i) => [slug, i]));
  const posicion = (slug: string) => indice.get(slug) ?? Infinity;
  const planes: Plan<T>[] = [];
  for (const [slug, nodo] of nodos) {
    nodo.relacionadas = [...relacionadas.get(slug)!].toSorted((a, b) => posicion(a) - posicion(b));
    for (const otro of nodo.relacionadas) {
      const destino = nodos.get(otro);
      // Cada par una sola vez, desde el que aparece primero (así la línea siempre baja).
      if (destino && posicion(otro) > posicion(slug)) planes.push(planificar(nodo, destino));
    }
  }

  function planificar(a: NodoMapa<T>, b: NodoMapa<T>): Plan<T> {
    const fa = filaDe.get(a.norma.slug)!;
    const fb = filaDe.get(b.norma.slug)!;
    if (fa === fb) {
      const vecinos = Math.abs(b.x - a.x) === paso;
      return { a, b, tipo: vecinos ? "vecinos" : "misma-fila", tramos: [] };
    }
    const plan: Plan<T> = { a, b, tipo: "abajo", tramos: [] };
    if (fb > fa + 1) plan.canal = canalLibre(fa + 1, fb - 1, centro(a), centro(b));
    return plan;
  }

  /** Coordenada x más cercana al punto medio que queda libre en todas las filas intermedias. */
  function canalLibre(desde: number, hasta: number, xa: number, xb: number): number {
    const minimo = inicioNodos - m.margen / 2;
    const maximo = ancho - m.borde - m.margen / 2;
    let libres: [number, number][] = [[minimo, maximo]];
    for (let f = desde; f <= hasta; f++) {
      const ocupados = filas[f].nodos.map((n) => [n.x - m.holgura, n.x + m.anchoNodo + m.holgura] as const);
      libres = libres.flatMap(([i, d]) => restar([i, d], ocupados));
    }
    const medio = (xa + xb) / 2;
    let mejor = maximo;
    for (const [i, d] of libres) {
      // Un hueco entre dos recuadros se recorre por su centro; uno amplio, por el punto más cercano.
      const candidato = d - i <= m.separacionX ? (i + d) / 2 : Math.min(Math.max(medio, i), d);
      if (Math.abs(candidato - medio) < Math.abs(mejor - medio)) mejor = candidato;
    }
    return mejor;
  }

  // Puertos: cada línea sale y llega por un punto propio del borde, ordenados según hacia
  // dónde va, para que no partan del mismo punto ni se crucen al salir.
  const abajo = new Map<NodoMapa<T>, Puerto[]>();
  const arriba = new Map<NodoMapa<T>, Puerto[]>();
  const anotar = (mapa: Map<NodoMapa<T>, Puerto[]>, nodo: NodoMapa<T>, hacia: number) => {
    const puerto: Puerto = { x: 0, y: 0, hacia };
    mapa.set(nodo, [...(mapa.get(nodo) ?? []), puerto]);
    return puerto;
  };
  for (const plan of planes) {
    if (plan.tipo === "vecinos") continue;
    plan.salida = anotar(abajo, plan.a, plan.canal ?? centro(plan.b));
    plan.llegada =
      plan.tipo === "misma-fila"
        ? anotar(abajo, plan.b, centro(plan.a))
        : anotar(arriba, plan.b, plan.canal ?? centro(plan.a));
  }
  for (const [mapa, borde] of [
    [abajo, m.altoNodo],
    [arriba, 0],
  ] as const) {
    for (const [nodo, puertos] of mapa) {
      const ordenados = puertos.toSorted((p, q) => p.hacia - q.hacia);
      const util = m.anchoNodo - 2 * m.margen;
      ordenados.forEach((puerto, i) => {
        puerto.x = redondear(nodo.x + m.margen + (util * (i + 1)) / (ordenados.length + 1));
        puerto.y = nodo.y + borde;
      });
    }
  }

  // Carriles: cada tramo horizontal tiene su altura propia dentro del pasillo de abajo de su fila.
  const pasillos = new Map<number, Tramo[]>();
  const tramo = (pasillo: number, desde: number, hasta: number) => {
    const t: Tramo = { desde, hasta, y: 0 };
    pasillos.set(pasillo, [...(pasillos.get(pasillo) ?? []), t]);
    return t;
  };
  for (const plan of planes) {
    if (plan.tipo === "vecinos") continue;
    const fa = filaDe.get(plan.a.norma.slug)!;
    const fb = filaDe.get(plan.b.norma.slug)!;
    const { salida, llegada } = plan as Required<Plan<T>>;
    // Sin canal (misma fila o fila siguiente) basta un tramo en el pasillo de abajo.
    if (plan.canal === undefined) plan.tramos.push(tramo(fa, salida.x, llegada.x));
    else plan.tramos.push(tramo(fa, salida.x, plan.canal), tramo(fb - 1, plan.canal, llegada.x));
  }
  for (const [f, tramos] of pasillos) {
    const arribaY = filas[f].y + m.altoNodo;
    const abajoY = filas[f + 1]?.y ?? arribaY + m.pie;
    // Los tramos cortos van más cerca de la fila de arriba; así no se cruzan con los largos.
    const ordenados = tramos.toSorted((p, q) => Math.abs(p.hasta - p.desde) - Math.abs(q.hasta - q.desde));
    ordenados.forEach((t, i) => {
      t.y = redondear(arribaY + ((abajoY - arribaY) * (i + 1)) / (ordenados.length + 1));
    });
  }

  // Varias líneas por el mismo canal vertical: cada una corrida unos píxeles.
  const usados = new Map<number, number>();
  for (const plan of planes) {
    if (plan.canal === undefined) continue;
    const clave = Math.round(plan.canal);
    const veces = usados.get(clave) ?? 0;
    usados.set(clave, veces + 1);
    plan.canal += (veces % 2 === 0 ? 1 : -1) * Math.ceil(veces / 2) * 6;
    plan.tramos[0].hasta = plan.canal;
    plan.tramos[1].desde = plan.canal;
  }

  const relaciones: RelacionMapa[] = planes.map((plan) => {
    const { a, b } = plan;
    let puntos: [number, number][];
    if (plan.tipo === "vecinos") {
      const yMedio = a.y + m.altoNodo / 2;
      puntos = [
        [a.x + m.anchoNodo, yMedio],
        [b.x, yMedio],
      ];
    } else {
      const { salida, llegada } = plan as Required<Plan<T>>;
      const [primero, segundo] = plan.tramos;
      puntos = [
        [salida.x, salida.y],
        [salida.x, primero.y],
      ];
      if (segundo) puntos.push([primero.hasta, primero.y], [segundo.desde, segundo.y]);
      puntos.push([llegada.x, (segundo ?? primero).y], [llegada.x, llegada.y]);
    }
    return { origen: a.norma.slug, destino: b.norma.slug, puntos, trazo: trazoRedondeado(puntos) };
  });

  return { ancho, alto, inicioNodos, grupos, relaciones };
}

const centro = (nodo: NodoMapa) => nodo.x + MEDIDAS.anchoNodo / 2;

/** Partes de [inicio, fin] que no tocan ninguno de los intervalos ocupados. */
function restar([inicio, fin]: readonly [number, number], ocupados: readonly (readonly [number, number])[]): [number, number][] {
  let partes: [number, number][] = [[inicio, fin]];
  for (const [o1, o2] of ocupados) {
    partes = partes.flatMap(([i, d]): [number, number][] => {
      if (o2 <= i || o1 >= d) return [[i, d]];
      const resto: [number, number][] = [];
      if (o1 > i) resto.push([i, o1]);
      if (o2 < d) resto.push([o2, d]);
      return resto;
    });
  }
  return partes;
}
