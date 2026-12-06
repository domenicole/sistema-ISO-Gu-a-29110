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

/** Devuelve el id creado o el motivo del fallo. `creado_por` lo pone la base (auth.uid()). */
export async function crear(fila: FilaNuevaOrganizacion) {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from("organizaciones").insert(fila).select("id").single();
  if (!error) return { id: data.id } as const;
  // 42501: RLS rechaza la inserción (rol sin permiso).
  return { fallo: error.code === "42501" ? "sin_permiso" : "servicio" } as const;
}
