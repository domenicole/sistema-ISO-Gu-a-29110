// Acceso a evaluaciones y respuestas (M4). Con la sesión del usuario: RLS deja escribir
// solo a administrador y evaluador. Solo lo usa src/services/evaluaciones.ts.
import { crearClienteServidor } from "@/lib/supabase/server";

const COLUMNAS =
  "id, fecha, porcentaje, estado, cerrada, organizaciones(id, nombre), normas(slug), usuarios(nombre), respuestas(item_id, valor)";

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

/**
 * Guarda o cambia la respuesta de un ítem (único por evaluación e ítem). Solo toca
 * `valor`: la observación, el responsable y las evidencias se conservan. null si guardó.
 */
export async function responder(evaluacionId: string, itemId: string, valor: string) {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase
    .from("respuestas")
    .upsert({ evaluacion_id: evaluacionId, item_id: itemId, valor }, { onConflict: "evaluacion_id,item_id" })
    .select("id");
  // 42501: RLS (rol sin permiso). 23514: el ítem no es de la norma de la evaluación.
  if (error) return error.code === "42501" ? "sin_permiso" : error.code === "23514" ? "item_ajeno" : "servicio";
  return data.length === 1 ? null : "sin_permiso";
}
