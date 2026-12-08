// Acceso a evaluaciones y respuestas (M4). Con la sesión del usuario: RLS deja escribir
// solo a administrador y evaluador. Solo lo usa src/services/evaluaciones.ts.
import { crearClienteServidor } from "@/lib/supabase/server";

const COLUMNAS =
  "id, fecha, porcentaje, estado, cerrada, organizaciones(id, nombre), normas(slug), usuarios(nombre), respuestas(id, item_id, valor, observacion, responsable, fecha, accion_mejora, evidencias(id, tipo, ruta, descripcion, creado_en))";

export interface DetalleRespuesta {
  observacion: string;
  responsable: string;
  fecha: string | null;
  accion_mejora: string;
}

/** Porcentaje y estado que se guardan en la evaluación (RF-09, RF-10). */
export interface ResultadoGuardado {
  porcentaje: number;
  estado: string;
}

/**
 * Código con el que la base rechaza cambios en una evaluación cerrada, en sus respuestas
 * o en sus evidencias (migración evaluaciones_cerradas).
 */
export const EVALUACION_CERRADA = "55000";

function fallo(accion: string, error: { message: string }): never {
  throw new Error(`No se pudo ${accion}: ${error.message}`);
}

export async function buscar(id: string) {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from("evaluaciones").select(COLUMNAS).eq("id", id).maybeSingle();
  if (error) fallo("leer la evaluación", error);
  return data;
}

/** Evaluaciones de una organización, de la más reciente a la más antigua (RF-14). */
export async function listarDeOrganizacion(organizacionId: string) {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase
    .from("evaluaciones")
    .select("id, fecha, porcentaje, estado, cerrada, normas(slug, codigo, titulo, orden), usuarios(nombre)")
    .eq("organizacion_id", organizacionId)
    .order("creado_en", { ascending: false });
  if (error) fallo("leer el historial de evaluaciones", error);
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
  if (error) {
    if (error.code === EVALUACION_CERRADA) return "cerrada";
    // 42501: RLS (rol sin permiso). 23514: el ítem no es de la norma de la evaluación.
    return error.code === "42501" ? "sin_permiso" : error.code === "23514" ? "item_ajeno" : "servicio";
  }
  return data.length === 1 ? null : "sin_permiso";
}

/** Lo que hace falta para calcular el cumplimiento: la norma y el valor de cada respuesta. */
export async function buscarParaCalcular(id: string) {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase
    .from("evaluaciones")
    .select("normas(slug), respuestas(item_id, valor)")
    .eq("id", id)
    .maybeSingle();
  if (error) fallo("leer las respuestas de la evaluación", error);
  return data;
}

/** Guarda el porcentaje y el estado recalculados de una evaluación abierta. */
export async function guardarResultado(id: string, resultado: ResultadoGuardado) {
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from("evaluaciones").update(resultado).eq("id", id).eq("cerrada", false);
  if (error) fallo("actualizar el porcentaje de la evaluación", error);
}

/** Guarda observación, responsable, fecha y acción de mejora. null si guardó. */
export async function guardarDetalle(respuestaId: string, detalle: DetalleRespuesta) {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from("respuestas").update(detalle).eq("id", respuestaId).select("id");
  if (error) return error.code === EVALUACION_CERRADA ? "cerrada" : "servicio";
  // Sin permiso o con un id que no existe no hay error: no cambia ninguna fila.
  return data.length === 1 ? null : "no_encontrado";
}

/**
 * Cierra la evaluación si sigue abierta (RF-14) y fija el resultado que conservará.
 * null si la cerró.
 */
export async function cerrar(id: string, resultado: ResultadoGuardado) {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase
    .from("evaluaciones")
    .update({ ...resultado, cerrada: true })
    .eq("id", id)
    .eq("cerrada", false)
    .select("id");
  if (error) return "servicio";
  // Sin permiso, con un id que no existe o ya cerrada no hay error: no cambia ninguna fila.
  return data.length === 1 ? null : "no_encontrada";
}

/** Lo que se copia de una evaluación para empezar la siguiente (RF-14), o null si no existe. */
export async function buscarParaCopiar(id: string) {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase
    .from("evaluaciones")
    .select(
      "organizacion_id, norma_id, porcentaje, estado, cerrada, respuestas(item_id, valor, observacion, responsable, fecha, accion_mejora)",
    )
    .eq("id", id)
    .maybeSingle();
  if (error) fallo("leer la evaluación anterior", error);
  return data;
}

export type EvaluacionACopiar = NonNullable<Awaited<ReturnType<typeof buscarParaCopiar>>>;

/**
 * Crea una evaluación con el resultado y las respuestas de `anterior`; el evaluador y la
 * fecha los pone la base. Si no se pueden copiar las respuestas, la borra. Devuelve su id.
 */
export async function copiar(anterior: EvaluacionACopiar): Promise<string> {
  const { organizacion_id, norma_id, porcentaje, estado, respuestas } = anterior;
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase
    .from("evaluaciones")
    .insert({ organizacion_id, norma_id, porcentaje, estado })
    .select("id")
    .single();
  if (error) fallo("crear la evaluación", error);

  if (respuestas.length > 0) {
    const copia = await supabase.from("respuestas").insert(respuestas.map((r) => ({ ...r, evaluacion_id: data.id })));
    if (copia.error) {
      await supabase.from("evaluaciones").delete().eq("id", data.id);
      fallo("copiar las respuestas", copia.error);
    }
  }
  return data.id;
}
