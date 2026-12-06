// Evaluaciones de una organización contra una norma (M4, RF-06, RF-07).
// Todos los roles las consultan; solo administrador y evaluador las crean y responden.
import { cache } from "react";
import { z } from "zod";
import { PATRON_SLUG, type NormaConApartados } from "@/domain/contenido";
import { VALORES, type ValorRespuesta } from "@/domain/evaluaciones";
import * as evaluaciones from "@/repositories/evaluaciones";
import { requireRol } from "@/services/auth";
import { obtenerNorma } from "@/services/contenido";
import type { Evidencia } from "@/services/evidencias";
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
  /** Respuesta por id de ítem; un ítem sin responder no aparece. */
  respuestas: Record<string, Respuesta>;
}

/** Respuesta a un ítem con su detalle (RF-08, RF-12). */
export interface Respuesta {
  id: string;
  valor: ValorRespuesta;
  observacion: string;
  responsable: string;
  fecha: string | null;
  accionMejora: string;
  /** En el orden en que se agregaron. */
  evidencias: Evidencia[];
}

/** A dónde lleva «Evaluar»: a la evaluación, o falta elegir organización o la norma no existe. */
export type ResultadoEvaluar =
  | { evaluacionId: string }
  | { falta: "organizacion"; slug: string }
  | { falta: "norma" };

const slugValido = z.string().regex(PATRON_SLUG);
const idValido = z.uuid();
const respuesta = z.object({ evaluacionId: z.uuid(), itemId: z.uuid(), valor: z.enum(VALORES) });

const texto = (maximo: number, campo: string) =>
  z.string().trim().max(maximo, `${campo} admite hasta ${maximo} caracteres.`);
const detalle = z.object({
  respuestaId: z.uuid("La respuesta no es válida. Actualiza la página."),
  observacion: texto(2000, "La observación"),
  responsable: texto(120, "El responsable"),
  // El campo de fecha vacío llega como "".
  fecha: z.union([z.literal(""), z.iso.date("Escribe una fecha válida.")]).transform((fecha) => fecha || null),
  accionMejora: texto(2000, "La acción de mejora"),
});

const FALLOS_AL_RESPONDER = {
  sin_permiso: "Tu rol no permite responder esta evaluación.",
  item_ajeno: "Ese ítem no pertenece a la norma de esta evaluación. Actualiza la página.",
  servicio: "No se pudo guardar la respuesta. Inténtalo de nuevo.",
};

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
    respuestas: Object.fromEntries(
      fila.respuestas.map((r) => [
        r.item_id,
        {
          id: r.id,
          valor: r.valor as ValorRespuesta,
          observacion: r.observacion,
          responsable: r.responsable,
          fecha: r.fecha,
          accionMejora: r.accion_mejora,
          evidencias: r.evidencias
            .toSorted((a, b) => a.creado_en.localeCompare(b.creado_en))
            .map(({ id, tipo, ruta, descripcion }) => ({ id, tipo: tipo as Evidencia["tipo"], ruta, descripcion })),
        },
      ]),
    ),
  };
});

/** Marca un ítem con C, P, NC o NA al hacer clic (RF-07). null si guardó, o el mensaje. */
export async function responderItem(datos: unknown): Promise<string | null> {
  await requireRol("administrador", "evaluador");
  const validos = respuesta.safeParse(datos);
  if (!validos.success) return "La respuesta no es válida. Actualiza la página.";

  const { evaluacionId, itemId, valor } = validos.data;
  const fallo = await evaluaciones.responder(evaluacionId, itemId, valor);
  return fallo ? FALLOS_AL_RESPONDER[fallo] : null;
}

/** Guarda observación, responsable, fecha y acción de mejora (RF-08, RF-12). null o el mensaje. */
export async function guardarDetalle(datos: unknown): Promise<string | null> {
  await requireRol("administrador", "evaluador");
  const validos = detalle.safeParse(datos);
  if (!validos.success) return validos.error.issues[0].message;

  const { respuestaId, accionMejora, ...resto } = validos.data;
  const fallo = await evaluaciones.guardarDetalle(respuestaId, { ...resto, accion_mejora: accionMejora });
  if (!fallo) return null;
  return fallo === "no_encontrado"
    ? "No se encontró la respuesta. Actualiza la página."
    : "No se pudo guardar el detalle. Inténtalo de nuevo.";
}
