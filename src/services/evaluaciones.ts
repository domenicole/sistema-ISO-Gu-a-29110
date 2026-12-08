// Evaluaciones de una organización contra una norma (M4, RF-06, RF-07).
// Todos los roles las consultan; solo administrador y evaluador las crean y responden.
// Cada respuesta recalcula y guarda el porcentaje y el estado (RF-09, RF-10), que la
// evaluación conserva al cerrarse (RF-14).
import { cache } from "react";
import { z } from "zod";
import { PATRON_SLUG, type NormaConApartados } from "@/domain/contenido";
import { calcularNorma, type EstadoAplicacion } from "@/domain/cumplimiento";
import { AVISO_CERRADA, VALORES, type ValorRespuesta } from "@/domain/evaluaciones";
import * as evaluaciones from "@/repositories/evaluaciones";
import { requireRol } from "@/services/auth";
import { obtenerNorma } from "@/services/contenido";
import type { Evidencia } from "@/services/evidencias";
import { obtenerOrganizacion, organizacionActiva } from "@/services/organizaciones";

export interface Evaluacion {
  id: string;
  fecha: string;
  porcentaje: number;
  estado: EstadoAplicacion;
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

/** Una evaluación del historial (RF-14), sin su lista de verificación. */
export interface ResumenEvaluacion {
  id: string;
  fecha: string;
  porcentaje: number;
  estado: EstadoAplicacion;
  cerrada: boolean;
  evaluador: string | null;
}

/** Evaluaciones de una organización para una norma: permiten comparar el avance. */
export interface HistorialNorma {
  norma: { slug: string; codigo: string; titulo: string };
  /** De la más reciente a la más antigua. */
  evaluaciones: ResumenEvaluacion[];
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
  cerrada: AVISO_CERRADA,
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
    estado: fila.estado as EstadoAplicacion,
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

/**
 * Historial de una organización (RF-14): sus evaluaciones agrupadas por norma, con las
 * normas en el orden de la biblioteca. Vacío si el id no es válido.
 */
export async function historialDeOrganizacion(organizacionId: unknown): Promise<HistorialNorma[]> {
  await requireRol();
  const valido = idValido.safeParse(organizacionId);
  if (!valido.success) return [];

  const grupos = new Map<string, { orden: number; historial: HistorialNorma }>();
  for (const { normas: norma, usuarios, ...fila } of await evaluaciones.listarDeOrganizacion(valido.data)) {
    if (!norma) continue;
    const { slug, codigo, titulo, orden } = norma;
    let grupo = grupos.get(slug);
    if (!grupo) {
      grupo = { orden, historial: { norma: { slug, codigo, titulo }, evaluaciones: [] } };
      grupos.set(slug, grupo);
    }
    grupo.historial.evaluaciones.push({
      ...fila,
      estado: fila.estado as EstadoAplicacion,
      evaluador: usuarios?.nombre ?? null,
    });
  }
  return [...grupos.values()].toSorted((a, b) => a.orden - b.orden).map((grupo) => grupo.historial);
}

/** Marca un ítem con C, P, NC o NA al hacer clic (RF-07). null si guardó, o el mensaje. */
export async function responderItem(datos: unknown): Promise<string | null> {
  await requireRol("administrador", "evaluador");
  const validos = respuesta.safeParse(datos);
  if (!validos.success) return "La respuesta no es válida. Actualiza la página.";

  const { evaluacionId, itemId, valor } = validos.data;
  const fallo = await evaluaciones.responder(evaluacionId, itemId, valor);
  if (fallo) return FALLOS_AL_RESPONDER[fallo];
  await recalcular(evaluacionId);
  return null;
}

/**
 * Porcentaje y estado con las respuestas actuales y la lista vigente de la norma
 * (CONTEXTO, sección 5). null si la evaluación o su norma no existen.
 */
async function calcularResultado(id: string) {
  const fila = await evaluaciones.buscarParaCalcular(id);
  const norma = fila?.normas ? await obtenerNorma(fila.normas.slug) : null;
  if (!fila || !norma) return null;
  const valores = new Map(fila.respuestas.map((r) => [r.item_id, r.valor as ValorRespuesta]));
  const { porcentaje, estado } = calcularNorma(norma.apartados, valores).resultado;
  return { porcentaje, estado };
}

/** Recalcula y guarda el porcentaje y el estado de una evaluación abierta. */
async function recalcular(id: string) {
  const resultado = await calcularResultado(id);
  if (resultado) await evaluaciones.guardarResultado(id, resultado);
}

/** Guarda observación, responsable, fecha y acción de mejora (RF-08, RF-12). null o el mensaje. */
export async function guardarDetalle(datos: unknown): Promise<string | null> {
  await requireRol("administrador", "evaluador");
  const validos = detalle.safeParse(datos);
  if (!validos.success) return validos.error.issues[0].message;

  const { respuestaId, accionMejora, ...resto } = validos.data;
  const fallo = await evaluaciones.guardarDetalle(respuestaId, { ...resto, accion_mejora: accionMejora });
  if (!fallo) return null;
  if (fallo === "cerrada") return AVISO_CERRADA;
  return fallo === "no_encontrado"
    ? "No se encontró la respuesta. Actualiza la página."
    : "No se pudo guardar el detalle. Inténtalo de nuevo.";
}

/**
 * Cierra la evaluación (RF-14): queda de solo lectura, también en la base, y conserva el
 * porcentaje y el estado calculados al cerrarla, aunque después cambie la lista, para
 * compararla con las siguientes. null si la cerró, o el mensaje.
 */
export async function cerrarEvaluacion(id: unknown): Promise<string | null> {
  await requireRol("administrador", "evaluador");
  const valido = idValido.safeParse(id);
  const resultado = valido.success ? await calcularResultado(valido.data) : null;
  const fallo = valido.success && resultado ? await evaluaciones.cerrar(valido.data, resultado) : "no_encontrada";
  if (!fallo) return null;
  return fallo === "no_encontrada"
    ? "No se encontró la evaluación o ya estaba cerrada. Actualiza la página."
    : "No se pudo cerrar la evaluación. Inténtalo de nuevo.";
}

/**
 * Nueva evaluación a partir de una cerrada (RF-14): copia sus respuestas con responsable,
 * fecha, observación y acción de mejora, para registrar solo lo que cambió. Las evidencias
 * no se copian: se adjuntan las vigentes. Su porcentaje se calcula con la lista vigente.
 * Si ya hay una abierta de esa organización y norma, lleva a ella en vez de duplicarla.
 */
export async function nuevaDesdeAnterior(id: unknown): Promise<{ evaluacionId: string } | { error: string }> {
  await requireRol("administrador", "evaluador");
  const valido = idValido.safeParse(id);
  const anterior = valido.success ? await evaluaciones.buscarParaCopiar(valido.data) : null;
  if (!anterior) return { error: "No se encontró la evaluación. Actualiza la página." };
  if (!anterior.cerrada) return { error: "Cierra esta evaluación antes de iniciar la siguiente." };

  const abierta = await evaluaciones.buscarAbierta(anterior.organizacion_id, anterior.norma_id);
  if (abierta) return { evaluacionId: abierta };
  const nueva = await evaluaciones.copiar(anterior);
  await recalcular(nueva);
  return { evaluacionId: nueva };
}
