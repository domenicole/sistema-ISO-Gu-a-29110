// Mapa de una familia (M1, RF-03): grupos por tipo, relaciones según `normasVinculadas`
// y posiciones de cada recuadro. Todo sale de los datos: nada está escrito para 29110.
import { agruparPorTipo } from "./biblioteca";
import type { Norma } from "./contenido";

/** Medidas del dibujo en unidades del SVG. */
export const MEDIDAS = {
  anchoNodo: 208,
  altoNodo: 76,
  separacionX: 24,
  separacionY: 16,
  porFila: 4,
  /** Espacio para el título del grupo dentro de su banda. */
  cabecera: 40,
  /** Relleno inferior de la banda de cada grupo. */
  pie: 16,
  /** Espacio libre entre bandas, por donde bajan las líneas. */
  entreGrupos: 32,
  /** Distancia del borde del dibujo a las bandas. */
  borde: 8,
  /** Distancia del borde del dibujo a los recuadros. */
  margen: 24,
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
  /** Trazo SVG (atributo d) de la línea que une ambos recuadros. */
  trazo: string;
}

export interface Mapa<T extends Norma = Norma> {
  ancho: number;
  alto: number;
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

/**
 * Línea entre dos recuadros (`a` aparece antes que `b`): recta entre los lados si son
 * vecinos en la fila, curva poco profunda por debajo si están en la misma fila
 * (queda en el espacio libre, sin pasar detrás de la fila siguiente) o curva que baja.
 */
function trazo(a: NodoMapa, b: NodoMapa): string {
  const { anchoNodo, altoNodo, separacionX, separacionY } = MEDIDAS;
  if (a.y === b.y && b.x - a.x === anchoNodo + separacionX) {
    const y = a.y + altoNodo / 2;
    return `M ${a.x + anchoNodo} ${y} L ${b.x} ${y}`;
  }
  const ax = a.x + anchoNodo / 2;
  const bx = b.x + anchoNodo / 2;
  const ay = a.y + altoNodo;
  if (a.y === b.y) {
    const curva = ay + separacionY;
    return `M ${ax} ${ay} C ${ax} ${curva}, ${bx} ${curva}, ${bx} ${ay}`;
  }
  const medio = (ay + b.y) / 2;
  return `M ${ax} ${ay} C ${ax} ${medio}, ${bx} ${medio}, ${bx} ${b.y}`;
}

/**
 * Mapa de las normas de una familia: un grupo por tipo en orden de lectura
 * (como capítulos), hasta `porFila` recuadros por fila, y una línea por cada par
 * de normas vinculadas (sin importar quién declara el vínculo ni repetirlo).
 */
export function construirMapa<T extends Norma>(normas: T[]): Mapa<T> {
  const m = MEDIDAS;
  const capitulos = agruparPorTipo(normas);
  // Tantas columnas como el grupo más grande, hasta `porFila`.
  const columnas = Math.min(m.porFila, Math.max(1, ...capitulos.map((grupo) => grupo.normas.length)));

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
  const grupos = capitulos.map((capitulo, numero) => {
    const filas = Math.ceil(capitulo.normas.length / columnas);
    const alto = m.cabecera + filas * m.altoNodo + (filas - 1) * m.separacionY + m.pie;
    const grupo: GrupoMapa<T> = {
      tipo: capitulo.tipo,
      numero: numero + 1,
      y,
      alto,
      nodos: capitulo.normas.map((norma, i) => {
        const nodo: NodoMapa<T> = {
          norma,
          x: m.margen + (i % columnas) * (m.anchoNodo + m.separacionX),
          y: y + m.cabecera + Math.floor(i / columnas) * (m.altoNodo + m.separacionY),
          codigo: partirLineas(norma.codigo, m.caracteresCodigo, 1)[0] ?? "",
          lineas: partirLineas(norma.titulo, m.caracteresTitulo, 2),
          relacionadas: [],
        };
        nodos.set(norma.slug, nodo);
        return nodo;
      }),
    };
    y += alto + m.entreGrupos;
    return grupo;
  });

  // Vínculos en el orden en que aparecen los recuadros; los que no están en el mapa, al final.
  const indice = new Map([...nodos.keys()].map((slug, i) => [slug, i]));
  const posicion = (slug: string) => indice.get(slug) ?? Infinity;
  const lineas: RelacionMapa[] = [];
  for (const [slug, nodo] of nodos) {
    nodo.relacionadas = [...relacionadas.get(slug)!].toSorted((a, b) => posicion(a) - posicion(b));
    for (const otro of nodo.relacionadas) {
      const destino = nodos.get(otro);
      // Cada par una sola vez, desde el que aparece primero (así la línea siempre baja).
      if (destino && posicion(otro) > posicion(slug)) {
        lineas.push({ origen: slug, destino: otro, trazo: trazo(nodo, destino) });
      }
    }
  }

  return {
    ancho: 2 * m.margen + columnas * m.anchoNodo + (columnas - 1) * m.separacionX,
    alto: grupos.length > 0 ? y - m.entreGrupos + m.borde : 0,
    grupos,
    relaciones: lineas,
  };
}
