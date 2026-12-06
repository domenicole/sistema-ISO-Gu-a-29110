// Acceso a organizaciones (RF-05). Con la sesión del usuario: RLS decide quién escribe
// (administrador y evaluador). Solo lo usa src/services/organizaciones.ts.
import { crearClienteServidor } from "@/lib/supabase/server";

const COLUMNAS = "id, nombre, num_personas, perfil_objetivo, creado_en, evaluaciones(count)";

export interface FilaNuevaOrganizacion {
  nombre: string;
  num_personas: number;
  perfil_objetivo: string;
}

export async function listar() {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from("organizaciones").select(COLUMNAS).order("nombre");
  if (error) throw new Error(`No se pudieron leer las organizaciones: ${error.message}`);
  return data;
}

export async function buscar(id: string) {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from("organizaciones").select(COLUMNAS).eq("id", id).maybeSingle();
  if (error) throw new Error(`No se pudo leer la organización: ${error.message}`);
  return data;
}

/** Devuelve el id creado o el motivo del fallo. `creado_por` lo pone la base (auth.uid()). */
export async function crear(fila: FilaNuevaOrganizacion) {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from("organizaciones").insert(fila).select("id").single();
  if (!error) return { id: data.id } as const;
  // 42501: RLS rechaza la inserción (rol sin permiso).
  return { fallo: error.code === "42501" ? "sin_permiso" : "servicio" } as const;
}

/** null si guardó. Sin permiso o con un id que no existe no hay error: no cambia ninguna fila. */
export async function actualizar(id: string, cambios: FilaNuevaOrganizacion) {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from("organizaciones").update(cambios).eq("id", id).select("id");
  if (error) return "servicio";
  return data.length === 1 ? null : "no_encontrado";
}

/** null si la borró. Con evaluaciones la base lo impide ("on delete restrict"). */
export async function eliminar(id: string) {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from("organizaciones").delete().eq("id", id).select("id");
  // 23503: la referencian evaluaciones.
  if (error) return error.code === "23503" ? "con_evaluaciones" : "servicio";
  return data.length === 1 ? null : "no_encontrado";
}
