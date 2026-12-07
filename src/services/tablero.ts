// Tablero de estado (M5, RF-09, RF-11): cumplimiento por organización y por norma.
// Todos los roles lo consultan. El porcentaje se calcula con las respuestas actuales
// (src/domain/cumplimiento.ts), porque la organización suma C, P, T y NA de cada norma
// (CONTEXTO, sección 5, decisión 5) y esos conteos no se guardan en la evaluación.
import { cache } from "react";
import { z } from "zod";
import { brechasDeNorma, type Brecha } from "@/domain/brechas";
import type { NormaConApartados } from "@/domain/contenido";
import {
  calcularNorma,
  sumarResultados,
  type ResultadoCumplimiento,
  type ResultadoNorma,
  type Valor,
} from "@/domain/cumplimiento";
import * as tablero from "@/repositories/tablero";
import { requireRol } from "@/services/auth";
import { listarNormasConApartados } from "@/services/contenido";
import { listarOrganizaciones, obtenerOrganizacion, type Organizacion } from "@/services/organizaciones";

type FilaEvaluacion = Awaited<ReturnType<typeof tablero.listarEvaluaciones>>[number];

/** Estado de una norma en una organización, según su última evaluación. */
export interface EstadoNorma extends ResultadoNorma {
  norma: { slug: string; codigo: string; titulo: string; tipo: string };
  /** Última evaluación de la norma; null si aún no se evalúa («No iniciado»). */
  evaluacion: { id: string; fecha: string; evaluador: string | null; cerrada: boolean } | null;
  /** Ítems «Cumple» sin evidencia: se advierte (decisión 4). */
  cumpleSinEvidencia: number;
  /** Ítems NC y P de la última evaluación (RF-12). */
  brechas: Brecha[];
}

/** Resultado global de la organización: solo suma las normas evaluadas. */
interface Indicadores {
  resultado: ResultadoCumplimiento;
  normasEvaluadas: number;
  totalNormas: number;
}

export interface ResumenOrganizacion extends Indicadores {
  organizacion: { id: string; nombre: string };
}

export interface TableroOrganizacion extends Indicadores {
  organizacion: Organizacion;
  /** Todas las normas registradas, en el orden de la biblioteca. */
  normas: EstadoNorma[];
}

/** Estado de cada norma con la última evaluación de la organización (`evaluaciones` va de la más reciente a la más antigua). */
function estadoDeNormas(normas: NormaConApartados[], evaluaciones: FilaEvaluacion[]): EstadoNorma[] {
  const ultima = new Map<string, FilaEvaluacion>();
  for (const evaluacion of evaluaciones) {
    if (!ultima.has(evaluacion.norma_id)) ultima.set(evaluacion.norma_id, evaluacion);
  }

  return normas.map((norma) => {
    const { id, slug, codigo, titulo, tipo, apartados } = norma;
    const fila = ultima.get(id);
    const respuestas = fila?.respuestas ?? [];
    const porItem = new Map(
      respuestas.map((r) => [
        r.item_id,
        { valor: r.valor as Valor, responsable: r.responsable, accionMejora: r.accion_mejora },
      ]),
    );
    return {
      norma: { slug, codigo, titulo, tipo },
      evaluacion: fila
        ? { id: fila.id, fecha: fila.fecha, evaluador: fila.usuarios?.nombre ?? null, cerrada: fila.cerrada }
        : null,
      ...calcularNorma(apartados, new Map([...porItem].map(([item, { valor }]) => [item, valor]))),
      cumpleSinEvidencia: respuestas.filter((r) => r.valor === "C" && !r.evidencias[0]?.count).length,
      brechas: fila ? brechasDeNorma(fila.id, norma, porItem) : [],
    };
  });
}

function indicadores(estados: EstadoNorma[]): Indicadores {
  const evaluadas = estados.filter((estado) => estado.evaluacion);
  return {
    resultado: sumarResultados(evaluadas.map((estado) => estado.resultado)),
    normasEvaluadas: evaluadas.length,
    totalNormas: estados.length,
  };
}

/** Cumplimiento global de cada organización (RF-09), para la portada del tablero. */
export async function resumenOrganizaciones(): Promise<ResumenOrganizacion[]> {
  await requireRol();
  const [organizaciones, normas, evaluaciones] = await Promise.all([
    listarOrganizaciones(),
    listarNormasConApartados(),
    tablero.listarEvaluaciones(),
  ]);

  const porOrganizacion = Map.groupBy(evaluaciones, (evaluacion) => evaluacion.organizacion_id);
  return organizaciones.map(({ id, nombre }) => ({
    organizacion: { id, nombre },
    ...indicadores(estadoDeNormas(normas, porOrganizacion.get(id) ?? [])),
  }));
}

/**
 * Tablero de una organización: su resultado global y el de cada norma. null si no existe.
 * `cache`: la página lo pide para el título y para el contenido con una sola consulta.
 */
export const tableroDeOrganizacion = cache(async (organizacionId: unknown): Promise<TableroOrganizacion | null> => {
  await requireRol();
  const valido = z.uuid().safeParse(organizacionId);
  if (!valido.success) return null;

  const [organizacion, normas, evaluaciones] = await Promise.all([
    obtenerOrganizacion(valido.data),
    listarNormasConApartados(),
    tablero.listarEvaluaciones(valido.data),
  ]);
  if (!organizacion) return null;

  const estados = estadoDeNormas(normas, evaluaciones);
  return { organizacion, ...indicadores(estados), normas: estados };
});
