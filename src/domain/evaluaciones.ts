// Lista de verificación (M4, RF-06): cómo se presenta una norma para evaluarla.
// Lógica pura: sin framework ni base de datos.

/** Respuestas posibles de un ítem (RF-07): cumple, parcial, no cumple, no aplica. */
export const VALORES = ["C", "P", "NC", "NA"] as const;
export type ValorRespuesta = (typeof VALORES)[number];

export const ETIQUETA_VALOR: Record<ValorRespuesta, string> = {
  C: "Cumple",
  P: "Cumple parcialmente",
  NC: "No cumple",
  NA: "No aplica",
};

export const SIN_PROCESO = "Sin proceso asignado";

export interface GrupoProceso<T> {
  proceso: string;
  /** Apartados (actividades) del proceso, en su orden original. */
  apartados: T[];
}

/**
 * Agrupa los apartados ya ordenados por proceso (p. ej. Gestión del Proyecto,
 * Implementación de Software), en el orden en que aparece cada proceso. Los nombres
 * salen de los datos: sirve para cualquier familia de normas.
 */
export function agruparPorProceso<T extends { proceso: string }>(apartados: T[]): GrupoProceso<T>[] {
  const grupos = new Map<string, T[]>();
  for (const apartado of apartados) {
    const proceso = apartado.proceso.trim() || SIN_PROCESO;
    const grupo = grupos.get(proceso);
    if (grupo) grupo.push(apartado);
    else grupos.set(proceso, [apartado]);
  }
  return [...grupos].map(([proceso, delProceso]) => ({ proceso, apartados: delProceso }));
}
