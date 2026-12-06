// Evaluaciones de una organización contra una norma (M4, RF-06, RF-07).
// Todos los roles las consultan; solo administrador y evaluador las crean y responden.
import { cache } from "react";
import { z } from "zod";
import { PATRON_SLUG, type NormaConApartados } from "@/domain/contenido";
import * as evaluaciones from "@/repositories/evaluaciones";
import { requireRol } from "@/services/auth";
import { obtenerNorma } from "@/services/contenido";
import { obtenerOrganizacion, organizacionActiva } from "@/services/organizaciones";

export interface Evaluacion {
  id: string;
  fecha: string;
  porcentaje: number;
  estado: string;
  cerrada: boolean;
  organizacion: { id: string; nombre: string };
  /** Norma con sus apartados e ítems ordenados: es la lista de verificación. */
  norma: NormaConApartados;
  evaluador: string | null;
}

/** A dónde lleva «Evaluar»: a la evaluación, o falta elegir organización o la norma no existe. */
export type ResultadoEvaluar =
  | { evaluacionId: string }
  | { falta: "organizacion"; slug: string }
  | { falta: "norma" };

const slugValido = z.string().regex(PATRON_SLUG);
const idValido = z.uuid();

/**
 * «Evaluar» desde la ficha (contrato con JEA-04): reutiliza la evaluación sin cerrar
 * de la organización activa para esa norma, o la crea. Así se marca un ítem en
 * 2 clics: Evaluar → opción (RNF-01). `organizacionId` evalúa otra organización
 * (la recién elegida como activa) sin depender de la cookie.
 */
export async function abrirEvaluacion(slug: unknown, organizacionId?: unknown): Promise<ResultadoEvaluar> {
  await requireRol("administrador", "evaluador");
  const valido = slugValido.safeParse(slug);
  if (!valido.success) return { falta: "norma" };

  const [norma, organizacion] = await Promise.all([
    obtenerNorma(valido.data),
    organizacionId === undefined ? organizacionActiva() : obtenerOrganizacion(organizacionId),
  ]);
  if (!norma) return { falta: "norma" };
  if (!organizacion) return { falta: "organizacion", slug: norma.slug };

  const abierta = await evaluaciones.buscarAbierta(organizacion.id, norma.id);
  return { evaluacionId: abierta ?? (await evaluaciones.crear(organizacion.id, norma.id)) };
}

/**
 * La evaluación con su lista de verificación, o null si no existe.
 * `cache`: la página la pide para el título y para el contenido con una sola consulta.
 */
export const obtenerEvaluacion = cache(async (id: string): Promise<Evaluacion | null> => {
  await requireRol();
  if (!idValido.safeParse(id).success) return null;
  const fila = await evaluaciones.buscar(id);
  if (!fila?.organizaciones || !fila.normas) return null;

  const norma = await obtenerNorma(fila.normas.slug);
  if (!norma) return null;
  return {
    id: fila.id,
    fecha: fila.fecha,
    porcentaje: fila.porcentaje,
    estado: fila.estado,
    cerrada: fila.cerrada,
    organizacion: fila.organizaciones,
    norma,
    evaluador: fila.usuarios?.nombre ?? null,
  };
});
