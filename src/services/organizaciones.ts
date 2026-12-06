// Organizaciones o proyectos que se evalúan (RF-05). Todos los roles las ven;
// solo administrador y evaluador las registran (CONTEXTO, sección 7).
// La organización activa se recuerda en una cookie: con ella, «Evaluar» desde la
// ficha de una norma abre la lista de verificación sin preguntar (RNF-01).
import { cookies } from "next/headers";
import { cache } from "react";
import { z } from "zod";
import * as organizaciones from "@/repositories/organizaciones";
import { requireRol } from "@/services/auth";
import { listarNormas } from "@/services/contenido";

export interface Organizacion {
  id: string;
  nombre: string;
  numPersonas: number;
  /** Texto libre (extensibilidad): «Básico» en 29110, otro valor en otras familias. */
  perfilObjetivo: string;
  creadoEn: string;
  /** Evaluaciones registradas: con alguna, la organización no se puede eliminar. */
  evaluaciones: number;
}

const COOKIE_ACTIVA = "organizacion_activa";
const SEIS_MESES = 60 * 60 * 24 * 180;

const idValido = z.uuid();
/** El id si tiene formato de uuid; así un id manipulado no llega a la base. */
const leerId = (id: unknown) => {
  const resultado = idValido.safeParse(id);
  return resultado.success ? resultado.data : null;
};

const datosOrganizacion = z.object({
  nombre: z
    .string()
    .trim()
    .min(1, "Escribe el nombre.")
    .max(120, "El nombre admite hasta 120 caracteres."),
  // Llega como texto desde el formulario.
  numPersonas: z.coerce
    .number("Escribe el número de personas.")
    .int("El número de personas debe ser un entero.")
    .min(1, "Debe haber al menos 1 persona.")
    .max(100_000, "Revisa el número de personas."),
  perfilObjetivo: z.string().trim().max(60, "El perfil objetivo admite hasta 60 caracteres."),
});

const NO_ENCONTRADA = "No se encontró la organización. Actualiza la página.";

type FilaOrganizacion = Awaited<ReturnType<typeof organizaciones.listar>>[number];

function aOrganizacion(fila: FilaOrganizacion): Organizacion {
  return {
    id: fila.id,
    nombre: fila.nombre,
    numPersonas: fila.num_personas,
    perfilObjetivo: fila.perfil_objetivo,
    creadoEn: fila.creado_en,
    evaluaciones: fila.evaluaciones[0]?.count ?? 0,
  };
}

/** Valida el formulario y lo convierte a columnas, o devuelve el primer mensaje de error. */
function aFila(datos: unknown) {
  const validos = datosOrganizacion.safeParse(datos);
  if (!validos.success) return validos.error.issues[0].message;
  const { nombre, numPersonas, perfilObjetivo } = validos.data;
  return { nombre, num_personas: numPersonas, perfil_objetivo: perfilObjetivo };
}

export async function listarOrganizaciones(): Promise<Organizacion[]> {
  await requireRol();
  return (await organizaciones.listar()).map(aOrganizacion);
}

/** Perfiles de las normas registradas, para sugerirlos como perfil objetivo. */
export async function perfilesSugeridos(): Promise<string[]> {
  const normas = await listarNormas();
  return [...new Set(normas.flatMap((norma) => norma.perfiles))].sort((a, b) => a.localeCompare(b, "es"));
}

/**
 * La organización, o null si el id no existe o no es válido.
 * `cache`: la página la pide para el título y para el contenido con una sola consulta.
 */
export const obtenerOrganizacion = cache(async (id: unknown): Promise<Organizacion | null> => {
  await requireRol();
  const valido = leerId(id);
  if (!valido) return null;
  const fila = await organizaciones.buscar(valido);
  return fila ? aOrganizacion(fila) : null;
});

/** Devuelve null si se registró, o el mensaje que debe ver la persona. */
export async function crearOrganizacion(datos: unknown): Promise<string | null> {
  await requireRol("administrador", "evaluador");
  const fila = aFila(datos);
  if (typeof fila === "string") return fila;

  const creada = await organizaciones.crear(fila);
  if (!("fallo" in creada)) return null;
  return creada.fallo === "sin_permiso"
    ? "Tu rol no permite registrar organizaciones."
    : "No se pudo registrar la organización. Inténtalo de nuevo.";
}

/** Devuelve null si guardó, o el mensaje que debe ver la persona. */
export async function editarOrganizacion(id: unknown, datos: unknown): Promise<string | null> {
  await requireRol("administrador", "evaluador");
  const valido = leerId(id);
  if (!valido) return NO_ENCONTRADA;
  const fila = aFila(datos);
  if (typeof fila === "string") return fila;

  const fallo = await organizaciones.actualizar(valido, fila);
  if (!fallo) return null;
  return fallo === "no_encontrado" ? NO_ENCONTRADA : "No se pudieron guardar los cambios. Inténtalo de nuevo.";
}

/** Devuelve null si la eliminó. Una organización con evaluaciones no se elimina. */
export async function eliminarOrganizacion(id: unknown): Promise<string | null> {
  await requireRol("administrador", "evaluador");
  const valido = leerId(id);
  if (!valido) return NO_ENCONTRADA;

  const fallo = await organizaciones.eliminar(valido);
  if (fallo === "con_evaluaciones") {
    return "No se puede eliminar: la organización tiene evaluaciones. Consérvala para mantener su historial.";
  }
  if (fallo) return fallo === "no_encontrado" ? NO_ENCONTRADA : "No se pudo eliminar. Inténtalo de nuevo.";

  const almacen = await cookies();
  if (almacen.get(COOKIE_ACTIVA)?.value === valido) almacen.delete(COOKIE_ACTIVA);
  return null;
}

/** Organización con la que se evalúa ahora, o null si no se eligió o ya no existe. */
export const organizacionActiva = cache(async (): Promise<Organizacion | null> => {
  const id = (await cookies()).get(COOKIE_ACTIVA)?.value;
  return id ? obtenerOrganizacion(id) : null;
});

/** Recuerda la organización activa de quien evalúa. Devuelve null o el mensaje de error. */
export async function elegirOrganizacionActiva(id: unknown): Promise<string | null> {
  await requireRol("administrador", "evaluador");
  const organizacion = await obtenerOrganizacion(id);
  if (!organizacion) return NO_ENCONTRADA;

  (await cookies()).set(COOKIE_ACTIVA, organizacion.id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SEIS_MESES,
  });
  return null;
}
