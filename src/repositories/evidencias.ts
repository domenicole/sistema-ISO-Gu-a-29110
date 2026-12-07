// Acceso a evidencias de las respuestas (RF-08). Con la sesión del usuario: RLS deja
// escribir solo a administrador y evaluador. Solo lo usa src/services/evidencias.ts.
import { crearClienteServidor } from "@/lib/supabase/server";
import { EVALUACION_CERRADA } from "@/repositories/evaluaciones";

/** Bucket privado; sus permisos son los mismos que los de la tabla evidencias (DOM-04). */
const BUCKET = "evidencias";

export interface FilaNuevaEvidencia {
  respuesta_id: string;
  tipo: "archivo" | "enlace";
  ruta: string;
  descripcion: string;
}

/** Registra la evidencia. null si se guardó, o el motivo del fallo. */
export async function crear(fila: FilaNuevaEvidencia) {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from("evidencias").insert(fila);
  if (!error) return null;
  // 42501: RLS (rol sin permiso). 23503: la respuesta ya no existe.
  if (error.code === EVALUACION_CERRADA) return "cerrada";
  return error.code === "42501" ? "sin_permiso" : error.code === "23503" ? "sin_respuesta" : "servicio";
}

export async function buscar(id: string) {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from("evidencias").select("tipo, ruta").eq("id", id).maybeSingle();
  if (error) throw new Error(`No se pudo leer la evidencia: ${error.message}`);
  return data;
}

/**
 * Borra la evidencia y devuelve lo borrado (para quitar también su archivo), null si no
 * borró nada, o "cerrada" si la evaluación ya está cerrada.
 */
export async function eliminar(id: string): Promise<{ tipo: string; ruta: string } | null | "cerrada"> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from("evidencias").delete().eq("id", id).select("tipo, ruta");
  if (error?.code === EVALUACION_CERRADA) return "cerrada";
  if (error) throw new Error(`No se pudo eliminar la evidencia: ${error.message}`);
  return data[0] ?? null;
}

// Archivos ---------------------------------------------------------------------
// Se suben desde el navegador con una URL firmada: el archivo no pasa por el servidor
// de la aplicación (las Server Actions admiten como máximo 1 MB).

/** URL firmada para subir un archivo nuevo a `ruta`, o null si no hay permiso. */
export async function firmarSubida(ruta: string): Promise<string | null> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUploadUrl(ruta);
  return error ? null : data.signedUrl;
}

/** URL firmada para abrir el archivo durante `segundos`, o null si no existe o no hay permiso. */
export async function firmarDescarga(ruta: string, segundos: number): Promise<string | null> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(ruta, segundos);
  return error ? null : data.signedUrl;
}

export async function quitarArchivo(ruta: string): Promise<void> {
  const supabase = await crearClienteServidor();
  await supabase.storage.from(BUCKET).remove([ruta]);
}
