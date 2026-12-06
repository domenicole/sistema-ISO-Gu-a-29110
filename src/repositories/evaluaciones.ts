// Acceso a evaluaciones y respuestas (M4). Con la sesión del usuario: RLS deja escribir
// solo a administrador y evaluador. Solo lo usa src/services/evaluaciones.ts.
import { crearClienteServidor } from "@/lib/supabase/server";

const COLUMNAS =
  "id, fecha, porcentaje, estado, cerrada, organizaciones(id, nombre), normas(slug), usuarios(nombre)";

function fallo(accion: string, error: { message: string }): never {
  throw new Error(`No se pudo ${accion}: ${error.message}`);
}

export async function buscar(id: string) {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from("evaluaciones").select(COLUMNAS).eq("id", id).maybeSingle();
  if (error) fallo("leer la evaluación", error);
  return data;
}

/** Id de la evaluación sin cerrar más reciente de esa organización y norma, o null. */
export async function buscarAbierta(organizacionId: string, normaId: string): Promise<string | null> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase
    .from("evaluaciones")
    .select("id")
    .eq("organizacion_id", organizacionId)
    .eq("norma_id", normaId)
    .eq("cerrada", false)
    .order("creado_en", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) fallo("buscar la evaluación abierta", error);
  return data?.id ?? null;
}

/** Crea la evaluación; el evaluador y la fecha los pone la base. Devuelve su id. */
export async function crear(organizacionId: string, normaId: string): Promise<string> {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase
    .from("evaluaciones")
    .insert({ organizacion_id: organizacionId, norma_id: normaId })
    .select("id")
    .single();
  if (error) fallo("crear la evaluación", error);
  return data.id;
}
