// Acceso a familias, normas, apartados e ítems.
// Lectura: con la sesión del usuario (RLS). Escritura: recibe el cliente como parámetro,
// porque la usa el importador (scripts/importar-contenido.ts) con crearClienteAdmin().
import type { SupabaseClient } from "@supabase/supabase-js";
import type { FamiliaContenido, NormaContenido } from "@/domain/contenido";
import type { Database } from "@/lib/supabase/database.types";
import { crearClienteServidor } from "@/lib/supabase/server";

export type ClienteSupabase = SupabaseClient<Database>;

const COLUMNAS_NORMA =
  "id, familia_id, codigo, slug, titulo, edicion, tipo, proposito, introduccion, audiencia, perfiles, contenido_principal, normas_vinculadas, fuentes, enlace_oficial, tipo_acceso, enlace_verificado_el, orden";
const COLUMNAS_APARTADOS =
  "apartados(id, codigo, nombre, proceso, actividad, orden, items(id, codigo, enunciado, producto_esperado, rol_responsable, orden))";

function fallo(accion: string, error: { message: string }): never {
  throw new Error(`No se pudo ${accion}: ${error.message}`);
}

// Lectura --------------------------------------------------------------------

export async function listarFamilias() {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase
    .from("familias")
    .select("id, codigo, nombre, descripcion")
    .order("codigo");
  if (error) fallo("leer las familias", error);
  return data;
}

export async function listarNormas(familiaId?: string) {
  const supabase = await crearClienteServidor();
  let consulta = supabase.from("normas").select(COLUMNAS_NORMA).order("orden").order("codigo");
  if (familiaId) consulta = consulta.eq("familia_id", familiaId);
  const { data, error } = await consulta;
  if (error) fallo("leer las normas", error);
  return data;
}

/** Todas las normas con apartados e ítems (buscador de la biblioteca). */
export async function listarNormasConApartados() {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase
    .from("normas")
    .select(`${COLUMNAS_NORMA}, ${COLUMNAS_APARTADOS}`)
    .order("orden")
    .order("codigo");
  if (error) fallo("leer las normas con sus ítems", error);
  return data;
}

export async function buscarNormaPorSlug(slug: string) {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase
    .from("normas")
    .select(`${COLUMNAS_NORMA}, ${COLUMNAS_APARTADOS}`)
    .eq("slug", slug)
    .maybeSingle();
  if (error) fallo(`leer la norma ${slug}`, error);
  return data;
}

// Escritura (importador) -----------------------------------------------------

/** Crea o actualiza la familia por su código. Devuelve su id. */
export async function guardarFamilia(cliente: ClienteSupabase, familia: FamiliaContenido): Promise<string> {
  const { data, error } = await cliente
    .from("familias")
    .upsert(familia, { onConflict: "codigo" })
    .select("id")
    .single();
  if (error) fallo(`guardar la familia ${familia.codigo}`, error);
  return data.id;
}

export interface ResumenNorma {
  apartados: number;
  items: number;
  /** Ítems y apartados que ya no están en el JSON y se borraron. */
  borrados: number;
  /** Códigos de ítems que ya no están en el JSON pero se conservan porque tienen respuestas. */
  conservados: string[];
}

/**
 * Crea o actualiza una norma con sus apartados e ítems, identificándolos por código
 * (importar dos veces no duplica). Lo que ya no está en el JSON se borra, salvo los
 * ítems con respuestas: esos se conservan para no perder evaluaciones.
 */
export async function guardarNorma(
  cliente: ClienteSupabase,
  familiaId: string,
  norma: NormaContenido,
): Promise<ResumenNorma> {
  const { apartados, contenidoPrincipal, normasVinculadas, enlaceOficial, tipoAcceso, enlaceVerificadoEl, ...campos } =
    norma;

  const { data: fila, error } = await cliente
    .from("normas")
    .upsert(
      {
        ...campos,
        familia_id: familiaId,
        contenido_principal: contenidoPrincipal,
        normas_vinculadas: normasVinculadas,
        enlace_oficial: enlaceOficial,
        tipo_acceso: tipoAcceso,
        enlace_verificado_el: enlaceVerificadoEl,
      },
      { onConflict: "codigo" },
    )
    .select("id")
    .single();
  if (error) fallo(`guardar la norma ${norma.codigo}`, error);

  const { data: filasApartados, error: errorApartados } = await cliente
    .from("apartados")
    .upsert(
      apartados.map(({ codigo, nombre, proceso, actividad, orden }) => ({
        norma_id: fila.id,
        codigo,
        nombre,
        proceso,
        actividad,
        orden,
      })),
      { onConflict: "norma_id,codigo" },
    )
    .select("id, codigo");
  if (errorApartados) fallo(`guardar los apartados de ${norma.codigo}`, errorApartados);

  const idApartado = new Map(filasApartados.map((apartado) => [apartado.codigo, apartado.id]));
  const items = apartados.flatMap((apartado) =>
    apartado.items.map(({ productoEsperado, rolResponsable, ...item }) => ({
      ...item,
      apartado_id: idApartado.get(apartado.codigo)!,
      producto_esperado: productoEsperado,
      rol_responsable: rolResponsable,
    })),
  );
  const { error: errorItems } = await cliente.from("items").upsert(items, { onConflict: "apartado_id,codigo" });
  if (errorItems) fallo(`guardar los ítems de ${norma.codigo}`, errorItems);

  const limpieza = await borrarSobrantes(cliente, fila.id, norma);
  return { apartados: apartados.length, items: items.length, ...limpieza };
}

/** Borra apartados e ítems que ya no están en el JSON, salvo ítems con respuestas. */
async function borrarSobrantes(cliente: ClienteSupabase, normaId: string, norma: NormaContenido) {
  const enJson = new Map(norma.apartados.map((a) => [a.codigo, new Set(a.items.map((i) => i.codigo))]));

  const { data: actuales, error } = await cliente
    .from("apartados")
    .select("id, codigo, items(id, codigo)")
    .eq("norma_id", normaId);
  if (error) fallo(`revisar los apartados de ${norma.codigo}`, error);

  const itemsSobrantes = actuales.flatMap((apartado) =>
    apartado.items.filter((item) => !enJson.get(apartado.codigo)?.has(item.codigo)),
  );
  if (itemsSobrantes.length === 0 && actuales.every((apartado) => enJson.has(apartado.codigo))) {
    return { borrados: 0, conservados: [] };
  }

  const { data: respondidos, error: errorRespuestas } = await cliente
    .from("respuestas")
    .select("item_id")
    .in("item_id", itemsSobrantes.map((item) => item.id));
  if (errorRespuestas) fallo(`revisar las respuestas de ${norma.codigo}`, errorRespuestas);

  const conEvaluaciones = new Set(respondidos.map((respuesta) => respuesta.item_id));
  const aBorrar = itemsSobrantes.filter((item) => !conEvaluaciones.has(item.id)).map((item) => item.id);
  if (aBorrar.length > 0) {
    const { error: errorBorrar } = await cliente.from("items").delete().in("id", aBorrar);
    if (errorBorrar) fallo(`borrar ítems de ${norma.codigo}`, errorBorrar);
  }

  // Un apartado que salió del JSON se borra solo si no le quedan ítems con respuestas.
  const apartadosABorrar = actuales
    .filter((apartado) => !enJson.has(apartado.codigo))
    .filter((apartado) => apartado.items.every((item) => !conEvaluaciones.has(item.id)))
    .map((apartado) => apartado.id);
  if (apartadosABorrar.length > 0) {
    const { error: errorBorrar } = await cliente.from("apartados").delete().in("id", apartadosABorrar);
    if (errorBorrar) fallo(`borrar apartados de ${norma.codigo}`, errorBorrar);
  }

  return {
    borrados: aBorrar.length + apartadosABorrar.length,
    conservados: itemsSobrantes.filter((item) => conEvaluaciones.has(item.id)).map((item) => item.codigo),
  };
}
