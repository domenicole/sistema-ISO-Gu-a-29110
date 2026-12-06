// Evidencias de las respuestas (RF-08): enlaces http(s) o archivos del bucket privado.
// Todos los roles las consultan; solo administrador y evaluador las agregan o quitan.
import { z } from "zod";
import * as evidencias from "@/repositories/evidencias";
import { requireRol } from "@/services/auth";

export interface Evidencia {
  id: string;
  tipo: "archivo" | "enlace";
  /** URL del enlace, o ruta del archivo dentro del bucket. */
  ruta: string;
  descripcion: string;
}

const descripcion = z.string().trim().max(200, "La descripción admite hasta 200 caracteres.");
const nuevoEnlace = z.object({
  respuestaId: z.uuid("La respuesta no es válida. Actualiza la página."),
  // Solo http(s): un enlace "javascript:" ejecutaría código al abrirlo.
  url: z.string().trim().pipe(z.httpUrl("Escribe un enlace que empiece por http:// o https://.")),
  descripcion,
});

const FALLOS_AL_CREAR = {
  sin_permiso: "Tu rol no permite agregar evidencias.",
  sin_respuesta: "La respuesta ya no existe. Actualiza la página.",
  servicio: "No se pudo guardar la evidencia. Inténtalo de nuevo.",
};

/** Agrega un enlace como evidencia. Devuelve null si se guardó, o el mensaje. */
export async function agregarEnlace(datos: unknown): Promise<string | null> {
  await requireRol("administrador", "evaluador");
  const validos = nuevoEnlace.safeParse(datos);
  if (!validos.success) return validos.error.issues[0].message;

  const { respuestaId, url, descripcion } = validos.data;
  const fallo = await evidencias.crear({ respuesta_id: respuestaId, tipo: "enlace", ruta: url, descripcion });
  return fallo ? FALLOS_AL_CREAR[fallo] : null;
}

/** Quita una evidencia. Devuelve null si se quitó, o el mensaje. */
export async function eliminarEvidencia(id: unknown): Promise<string | null> {
  await requireRol("administrador", "evaluador");
  const valido = z.uuid().safeParse(id);
  if (!valido.success) return "No se encontró la evidencia. Actualiza la página.";

  const borrada = await evidencias.eliminar(valido.data);
  return borrada ? null : "No se encontró la evidencia. Actualiza la página.";
}
