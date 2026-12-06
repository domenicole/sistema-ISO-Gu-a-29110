// Organizaciones o proyectos que se evalúan (RF-05). Todos los roles las ven;
// solo administrador y evaluador las registran (CONTEXTO, sección 7).
import { z } from "zod";
import * as organizaciones from "@/repositories/organizaciones";
import { requireRol } from "@/services/auth";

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

export async function listarOrganizaciones(): Promise<Organizacion[]> {
  await requireRol();
  return (await organizaciones.listar()).map(aOrganizacion);
}

/** Devuelve null si se registró, o el mensaje que debe ver la persona. */
export async function crearOrganizacion(datos: unknown): Promise<string | null> {
  await requireRol("administrador", "evaluador");
  const validos = datosOrganizacion.safeParse(datos);
  if (!validos.success) return validos.error.issues[0].message;

  const { nombre, numPersonas, perfilObjetivo } = validos.data;
  const creada = await organizaciones.crear({
    nombre,
    num_personas: numPersonas,
    perfil_objetivo: perfilObjetivo,
  });
  if (!("fallo" in creada)) return null;
  return creada.fallo === "sin_permiso"
    ? "Tu rol no permite registrar organizaciones."
    : "No se pudo registrar la organización. Inténtalo de nuevo.";
}
