// Lecturas del tablero de estado (M5). Con la sesión del usuario: RLS deja leer a
// cualquier cuenta activa. Solo lo usa src/services/tablero.ts.
import { crearClienteServidor } from "@/lib/supabase/server";

/**
 * Evaluaciones con sus respuestas, de la más reciente a la más antigua: de una
 * organización o, sin `organizacionId`, de todas.
 */
export async function listarEvaluaciones(organizacionId?: string) {
  const supabase = await crearClienteServidor();
  let consulta = supabase
    .from("evaluaciones")
    .select(
      "id, organizacion_id, norma_id, fecha, cerrada, usuarios(nombre), respuestas(item_id, valor, responsable, accion_mejora, evidencias(count))",
    )
    .order("creado_en", { ascending: false });
  if (organizacionId) consulta = consulta.eq("organizacion_id", organizacionId);
  const { data, error } = await consulta;
  if (error) throw new Error(`No se pudo leer las evaluaciones del tablero: ${error.message}`);
  return data;
}
