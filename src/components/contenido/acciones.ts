"use server";

// Acciones de los formularios de administración de contenido (M7, RF-15).
// Validación, permisos y mensajes los decide src/services/contenido.ts.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import * as servicio from "@/services/contenido";

export interface EstadoFormulario {
  errores?: string[];
  /** Confirmación para el lector de pantalla y la vista. */
  guardado?: string;
  /** Lo escrito, para no perderlo si hay un error. */
  valores?: Record<string, string | string[]>;
}

/** Campos que admiten varios valores (casillas). */
const LISTAS = new Set(["normasVinculadas"]);

function leer(datos: FormData): Record<string, string | string[]> {
  const valores: Record<string, string | string[]> = {};
  for (const clave of new Set(datos.keys())) {
    if (clave.startsWith("$ACTION")) continue; // campos internos de React
    valores[clave] = LISTAS.has(clave) ? datos.getAll(clave).map(String) : String(datos.get(clave));
  }
  return valores;
}

/**
 * Tras guardar, todo lo que muestra contenido (biblioteca, mapa, fichas, listas) debe
 * leerse de nuevo, también las páginas que el navegador ya tenía precargadas.
 */
function terminar(
  resultado: servicio.ResultadoEdicion,
  valores: Record<string, string | string[]>,
  guardado: string,
): EstadoFormulario {
  if (!resultado.ok) return { errores: resultado.errores, valores };
  revalidatePath("/", "layout");
  return { guardado };
}

export async function accionCrearFamilia(_previo: EstadoFormulario, datos: FormData) {
  const valores = leer(datos);
  return terminar(await servicio.crearFamilia(valores), valores, `Familia creada: ${valores.codigo}`);
}

export async function accionEditarFamilia(_previo: EstadoFormulario, datos: FormData) {
  const valores = leer(datos);
  return terminar(await servicio.editarFamilia(valores.id, valores), valores, "Familia guardada.");
}

/** Al crear una norma se abre su página para agregarle apartados e ítems. */
export async function accionCrearNorma(_previo: EstadoFormulario, datos: FormData): Promise<EstadoFormulario> {
  const valores = leer(datos);
  const resultado = await servicio.crearNorma(valores.familiaId, valores);
  if (!resultado.ok) return { errores: resultado.errores, valores };
  revalidatePath("/", "layout");
  redirect(`/admin/contenido/normas/${resultado.id}`);
}

export async function accionEditarNorma(_previo: EstadoFormulario, datos: FormData) {
  const valores = leer(datos);
  return terminar(await servicio.editarNorma(valores.id, valores.familiaId, valores), valores, "Norma guardada.");
}

export async function accionCrearApartado(_previo: EstadoFormulario, datos: FormData) {
  const valores = leer(datos);
  return terminar(await servicio.crearApartado(valores.normaId, valores), valores, `Apartado creado: ${valores.codigo}`);
}

export async function accionEditarApartado(_previo: EstadoFormulario, datos: FormData) {
  const valores = leer(datos);
  return terminar(await servicio.editarApartado(valores.id, valores), valores, "Apartado guardado.");
}

export async function accionCrearItem(_previo: EstadoFormulario, datos: FormData) {
  const valores = leer(datos);
  return terminar(await servicio.crearItem(valores.apartadoId, valores), valores, `Ítem creado: ${valores.codigo}`);
}

export async function accionEditarItem(_previo: EstadoFormulario, datos: FormData) {
  const valores = leer(datos);
  return terminar(await servicio.editarItem(valores.id, valores), valores, "Ítem guardado.");
}

const ELIMINAR = {
  familia: servicio.eliminarFamilia,
  norma: servicio.eliminarNorma,
  apartado: servicio.eliminarApartado,
  item: servicio.eliminarItem,
};

export type EntidadEliminable = keyof typeof ELIMINAR;

/** Elimina lo indicado; una norma eliminada desde su página vuelve a la lista. */
export async function accionEliminar(_previo: EstadoFormulario, datos: FormData): Promise<EstadoFormulario> {
  const entidad = String(datos.get("entidad")) as EntidadEliminable;
  const eliminar = Object.hasOwn(ELIMINAR, entidad) ? ELIMINAR[entidad] : null;
  if (!eliminar) return { errores: ["Los datos enviados no son válidos."] };

  const resultado = await eliminar(datos.get("id"));
  if (!resultado.ok) return { errores: resultado.errores };
  revalidatePath("/", "layout");
  if (datos.get("volver")) redirect("/admin/contenido");
  return { guardado: "Eliminado." };
}
