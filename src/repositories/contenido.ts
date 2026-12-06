// Acceso a familias, normas, apartados e ítems.
// Lectura y administración (JEA-06): con la sesión del usuario, así RLS decide quién escribe.
// Importador: recibe el cliente como parámetro, porque scripts/importar-contenido.ts usa
// crearClienteAdmin().
import type { PostgrestError, SupabaseClient } from "@supabase/supabase-js";
import type { FamiliaContenido, NormaContenido } from "@/domain/contenido";
import type { ItemFormulario, NormaFormulario } from "@/domain/formularios-contenido";
import type { Database, TablesInsert, TablesUpdate } from "@/lib/supabase/database.types";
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

export async function buscarNormaPorId(id: string) {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase
    .from("normas")
    .select(`${COLUMNAS_NORMA}, ${COLUMNAS_APARTADOS}`)
    .eq("id", id)
    .maybeSingle();
  if (error) fallo(`leer la norma ${id}`, error);
  return data;
}

// Administración (JEA-06) ----------------------------------------------------

export type TablaContenido = "familias" | "normas" | "apartados" | "items";

/**
 * Por qué la base rechazó una escritura. «sin_efecto»: no cambió ninguna fila, porque
 * ya no existe o porque RLS no lo permite (un cambio sin permiso no da error).
 */
export type FalloEscritura = "repetido" | "en_uso" | "invalido" | "sin_efecto";

const FALLOS: Record<string, FalloEscritura> = {
  "23505": "repetido", // código o slug ya usado
  "23503": "en_uso", // on delete restrict: tiene normas, evaluaciones o respuestas
  "23514": "invalido", // restricción check o cambio de norma/apartado
  "42501": "sin_efecto", // inserción sin permiso
};

function falloEscritura(accion: string, error: PostgrestError): FalloEscritura {
  return FALLOS[error.code] ?? fallo(accion, error);
}

/** Columnas de una norma a partir de sus campos (formulario o JSON). */
function filaNorma({
  contenidoPrincipal,
  normasVinculadas,
  enlaceOficial,
  tipoAcceso,
  enlaceVerificadoEl,
  ...campos
}: NormaFormulario) {
  return {
    ...campos,
    contenido_principal: contenidoPrincipal,
    normas_vinculadas: normasVinculadas,
    enlace_oficial: enlaceOficial,
    tipo_acceso: tipoAcceso,
    enlace_verificado_el: enlaceVerificadoEl,
  };
}

/** Columnas de un ítem a partir de sus campos. */
function filaItem<T extends { productoEsperado: string; rolResponsable: string }>({
  productoEsperado,
  rolResponsable,
  ...item
}: T) {
  return { ...item, producto_esperado: productoEsperado, rol_responsable: rolResponsable };
}

/**
 * El cliente tipado no acepta un nombre de tabla genérico: se trata como «familias»
 * (todas tienen `id`) y la fila ya llega tipada por T.
 */
async function tablaContenido(tabla: TablaContenido) {
  const supabase = await crearClienteServidor();
  return supabase.from(tabla as "familias");
}

export async function insertar<T extends TablaContenido>(
  tabla: T,
  fila: TablesInsert<T>,
): Promise<{ id: string } | { fallo: FalloEscritura }> {
  const { data, error } = await (await tablaContenido(tabla)).insert(fila as never).select("id").single();
  if (error) return { fallo: falloEscritura(`crear en ${tabla}`, error) };
  return { id: data.id };
}

export async function actualizar<T extends TablaContenido>(
  tabla: T,
  id: string,
  cambios: TablesUpdate<T>,
): Promise<FalloEscritura | null> {
  const { data, error } = await (await tablaContenido(tabla)).update(cambios as never).eq("id", id).select("id");
  if (error) return falloEscritura(`guardar en ${tabla}`, error);
  return data.length === 0 ? "sin_efecto" : null;
}

export async function eliminar(tabla: TablaContenido, id: string): Promise<FalloEscritura | null> {
  const { data, error } = await (await tablaContenido(tabla)).delete().eq("id", id).select("id");
  if (error) return falloEscritura(`eliminar en ${tabla}`, error);
  return data.length === 0 ? "sin_efecto" : null;
}

export const crearNorma = (familiaId: string, norma: NormaFormulario) =>
  insertar("normas", { ...filaNorma(norma), familia_id: familiaId });

export const cambiarNorma = (id: string, familiaId: string, norma: NormaFormulario) =>
  actualizar("normas", id, { ...filaNorma(norma), familia_id: familiaId });

export const crearItem = (apartadoId: string, item: ItemFormulario) =>
  insertar("items", { ...filaItem(item), apartado_id: apartadoId });

export const cambiarItem = (id: string, item: ItemFormulario) => actualizar("items", id, filaItem(item));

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
  const { apartados, ...campos } = norma;

  const { data: fila, error } = await cliente
    .from("normas")
    .upsert({ ...filaNorma(campos), familia_id: familiaId }, { onConflict: "codigo" })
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
    apartado.items.map((item) => ({ ...filaItem(item), apartado_id: idApartado.get(apartado.codigo)! })),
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
