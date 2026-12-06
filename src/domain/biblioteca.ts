// Biblioteca (M1, RF-01): agrupación por tipo, orden de lectura y búsqueda por palabra clave.
// Nada está escrito para 29110: los grupos salen del campo `tipo` de cada norma (extensibilidad).
import { porOrden, type Item, type Norma, type NormaConApartados } from "./contenido";

/** Minúsculas y sin tildes: «Gestión» y «GESTION» se comparan igual. */
export function normalizar(texto: string): string {
  return texto.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("es").replace(/\s+/g, " ").trim();
}

/** id de ancla legible a partir de un texto: «Visión general» → «vision-general». */
export function ancla(...partes: string[]): string {
  return normalizar(partes.join(" ")).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export interface GrupoBiblioteca<T extends Norma = Norma> {
  tipo: string;
  normas: T[];
}

/**
 * Agrupa por `tipo`. Los grupos siguen el `orden` de su primera norma, así el
 * orden del libro lo deciden los datos (p. ej. Visión general antes que Guías).
 */
export function agruparPorTipo<T extends Norma>(normas: T[]): GrupoBiblioteca<T>[] {
  const grupos = new Map<string, T[]>();
  for (const norma of normas.toSorted(porOrden)) {
    const grupo = grupos.get(norma.tipo);
    if (grupo) grupo.push(norma);
    else grupos.set(norma.tipo, [norma]);
  }
  return [...grupos].map(([tipo, lista]) => ({ tipo, normas: lista }));
}

/** Normas en orden de lectura: grupo por grupo, como capítulos de un libro. */
export function ordenDeLectura<T extends Norma>(normas: T[]): T[] {
  return agruparPorTipo(normas).flatMap((grupo) => grupo.normas);
}

/** Capítulos anterior y siguiente de una norma dentro de su familia. */
export function capitulosVecinos<T extends Norma>(normas: T[], slug: string): { anterior: T | null; siguiente: T | null } {
  const actual = normas.find((norma) => norma.slug === slug);
  const libro = ordenDeLectura(normas.filter((norma) => norma.familiaId === actual?.familiaId));
  const i = libro.findIndex((norma) => norma.slug === slug);
  if (i === -1) return { anterior: null, siguiente: null };
  return { anterior: libro[i - 1] ?? null, siguiente: libro[i + 1] ?? null };
}

// Búsqueda -------------------------------------------------------------------

export type CampoBusqueda = "Código" | "Título" | "Propósito" | "Introducción" | "Ítems";

export interface ResultadoBusqueda {
  norma: NormaConApartados;
  /** Campos donde aparece alguno de los términos. */
  campos: CampoBusqueda[];
  /** Ítems que contienen todos los términos. */
  items: Item[];
}

/** Términos de la consulta, normalizados y sin repetir. */
export function terminos(consulta: string): string[] {
  return [...new Set(normalizar(consulta).split(" ").filter(Boolean))];
}

/**
 * Busca en código, título, propósito, introducción e ítems, sin distinguir tildes
 * ni mayúsculas. Una norma coincide si cada término aparece en alguno de sus textos.
 * Los resultados mantienen el orden de lectura.
 */
export function buscar(normas: NormaConApartados[], consulta: string): ResultadoBusqueda[] {
  const lista = terminos(consulta);
  if (lista.length === 0) return [];

  const resultados: ResultadoBusqueda[] = [];
  for (const norma of ordenDeLectura(normas)) {
    const items = norma.apartados.flatMap((apartado) => apartado.items);
    const textosItems = items.map((item) => normalizar(`${item.codigo} ${item.enunciado}`));
    const textos: [CampoBusqueda, string][] = [
      ["Código", normalizar(norma.codigo)],
      ["Título", normalizar(norma.titulo)],
      ["Propósito", normalizar(norma.proposito)],
      ["Introducción", normalizar(norma.introduccion)],
      ["Ítems", textosItems.join(" ")],
    ];

    const todo = textos.map(([, texto]) => texto).join(" ");
    if (!lista.every((termino) => todo.includes(termino))) continue;

    resultados.push({
      norma,
      campos: textos.filter(([, texto]) => lista.some((termino) => texto.includes(termino))).map(([campo]) => campo),
      items: items.filter((_, i) => lista.every((termino) => textosItems[i].includes(termino))),
    });
  }
  return resultados;
}
