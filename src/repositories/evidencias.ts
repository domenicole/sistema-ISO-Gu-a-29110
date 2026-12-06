// Acceso a evidencias de las respuestas (RF-08). Con la sesión del usuario: RLS deja
// escribir solo a administrador y evaluador. Solo lo usa src/services/evidencias.ts.
import { crearClienteServidor } from "@/lib/supabase/server";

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
  return error.code === "42501" ? "sin_permiso" : error.code === "23503" ? "sin_respuesta" : "servicio";
}

/** Borra la evidencia y devuelve lo borrado (para quitar también su archivo), o null si no borró nada. */
export async function eliminar(id: string): Promise<{ tipo: string; ruta: string } | null> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from("evidencias").delete().eq("id", id).select("tipo, ruta");
  if (error) throw new Error(`No se pudo eliminar la evidencia: ${error.message}`);
  return data[0] ?? null;
}
