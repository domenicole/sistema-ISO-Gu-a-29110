// Motor de cálculo del cumplimiento (RF-09) y del estado de aplicación (RF-10).
// Lógica pura: sin framework ni base de datos. Contrato y decisiones en CONTEXTO, sección 5.
//
//   Cumplimiento (%) = (C + 0,5 × P) / (T − NA) × 100
//
// Los ítems sin responder siguen contando en T.

import { agruparPorProceso, type ValorRespuesta } from "./evaluaciones";

export type Valor = ValorRespuesta;

export type EstadoAplicacion = "No iniciado" | "En inicio" | "En progreso" | "Casi conforme" | "Conforme";

export interface ResultadoCumplimiento {
  /** Redondeado a 2 decimales; el estado se calcula con el valor sin redondear. */
  porcentaje: number;
  estado: EstadoAplicacion;
  c: number;
  p: number;
  nc: number;
  na: number;
  sinResponder: number;
}

type Conteo = Omit<ResultadoCumplimiento, "porcentaje" | "estado">;

/** Mensaje para cuando todos los ítems son NA o no hay ítems (decisión 3). */
export const AVISO_SIN_APLICABLES = "Sin ítems aplicables";

/**
 * Porcentaje y estado de una norma con `totalItems` ítems, de los que se respondieron `valores`.
 * Lanza RangeError si el total no es un entero ≥ 0 o hay más respuestas que ítems.
 */
export function calcularCumplimiento(totalItems: number, valores: Valor[]): ResultadoCumplimiento {
  if (!Number.isInteger(totalItems) || totalItems < 0) {
    throw new RangeError(`Total de ítems inválido: ${totalItems}`);
  }
  if (valores.length > totalItems) {
    throw new RangeError(`Hay ${valores.length} respuestas para ${totalItems} ítems`);
  }
  const conteo: Conteo = { c: 0, p: 0, nc: 0, na: 0, sinResponder: totalItems - valores.length };
  for (const valor of valores) conteo[CAMPO[valor]]++;
  return resultadoDe(conteo);
}

/**
 * Cumplimiento de un conjunto de normas: suma C, P, NC, NA y los sin responder de cada
 * resultado y aplica la fórmula al total (no promedia porcentajes). Para la organización,
 * se pasa la última evaluación de cada norma (decisión 5).
 */
export function sumarResultados(resultados: ResultadoCumplimiento[]): ResultadoCumplimiento {
  const total: Conteo = { c: 0, p: 0, nc: 0, na: 0, sinResponder: 0 };
  for (const r of resultados) {
    total.c += r.c;
    total.p += r.p;
    total.nc += r.nc;
    total.na += r.na;
    total.sinResponder += r.sinResponder;
  }
  return resultadoDe(total);
}

export interface ItemEvaluado {
  proceso: string;
  /** null si el ítem aún no tiene respuesta. */
  valor: Valor | null;
}

/**
 * Cumplimiento por proceso: la misma fórmula sobre los ítems de cada uno (decisión 5),
 * en el orden en que aparece cada proceso. Los nombres salen de los datos.
 */
export function calcularPorProceso(items: ItemEvaluado[]): { proceso: string; resultado: ResultadoCumplimiento }[] {
  return agruparPorProceso(items).map(({ proceso, apartados: delProceso }) => ({
    proceso,
    resultado: calcularCumplimiento(
      delProceso.length,
      delProceso.flatMap(({ valor }) => (valor ? [valor] : [])),
    ),
  }));
}

/** Lista de verificación de una norma: apartados con su proceso y sus ítems. */
type ListaVerificacion = readonly { proceso: string; items: readonly { id: string }[] }[];

/**
 * Cada ítem de la lista con su proceso y su respuesta (null si no tiene). Las respuestas
 * a ítems que ya no están en la lista se ignoran.
 */
function itemsEvaluados(apartados: ListaVerificacion, valores: ReadonlyMap<string, Valor>): ItemEvaluado[] {
  return apartados.flatMap(({ proceso, items }) =>
    items.map(({ id }) => ({ proceso, valor: valores.get(id) ?? null })),
  );
}

export interface ResultadoNorma {
  resultado: ResultadoCumplimiento;
  /** Avance de cada proceso (decisión 5), en el orden de la lista. */
  procesos: { proceso: string; resultado: ResultadoCumplimiento }[];
}

/** Cumplimiento de una norma y de cada proceso con las respuestas de una evaluación (valor por id de ítem). */
export function calcularNorma(apartados: ListaVerificacion, valores: ReadonlyMap<string, Valor>): ResultadoNorma {
  const items = itemsEvaluados(apartados, valores);
  return {
    resultado: calcularCumplimiento(
      items.length,
      items.flatMap(({ valor }) => (valor ? [valor] : [])),
    ),
    procesos: calcularPorProceso(items),
  };
}

/**
 * Evolución de una norma entre evaluaciones (RF-14): cada punto con su diferencia, en puntos
 * porcentuales, respecto al anterior (null en el primero). Recibe los puntos de la
 * evaluación más antigua a la más reciente.
 */
export function conDiferencia<T extends { resultado: ResultadoCumplimiento }>(
  evolucion: T[],
): (T & { diferencia: number | null })[] {
  return evolucion.map((punto, i) => ({
    ...punto,
    diferencia: i === 0 ? null : redondear(punto.resultado.porcentaje - evolucion[i - 1].resultado.porcentaje),
  }));
}

/** Verdadero si no queda ningún ítem aplicable (T − NA = 0): mostrar AVISO_SIN_APLICABLES. */
export function sinItemsAplicables(r: ResultadoCumplimiento): boolean {
  return r.c + r.p + r.nc + r.sinResponder === 0;
}

const CAMPO = { C: "c", P: "p", NC: "nc", NA: "na" } as const satisfies Record<Valor, keyof Conteo>;

function resultadoDe(conteo: Conteo): ResultadoCumplimiento {
  const { c, p, nc, na, sinResponder } = conteo;
  const aplicables = c + p + nc + sinResponder; // T − NA
  // (2C + P) × 50 es entero: la división da exacto 40, 80 o 100 cuando corresponde.
  const exacto = aplicables === 0 ? 0 : ((2 * c + p) * 50) / aplicables;
  const hayRespuestas = c + p + nc + na > 0;
  return { porcentaje: redondear(exacto), estado: estadoDe(exacto, hayRespuestas, aplicables), ...conteo };
}

/** Tabla de rangos con el valor sin redondear (decisión 1): 39,5 → En inicio; 99,6 → Casi conforme. */
function estadoDe(exacto: number, hayRespuestas: boolean, aplicables: number): EstadoAplicacion {
  if (!hayRespuestas || aplicables === 0) return "No iniciado";
  if (exacto === 100) return "Conforme";
  if (exacto >= 80) return "Casi conforme";
  if (exacto >= 40) return "En progreso";
  return "En inicio";
}

function redondear(valor: number): number {
  return Math.round(valor * 100) / 100;
}
