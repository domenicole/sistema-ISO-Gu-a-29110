// Servicio de contenido (contrato de CONTEXTO, sección 8): biblioteca, fichas y listas
// de verificación leen las normas desde aquí. Convierte las filas a los tipos del dominio.
import { cache } from "react";
import { z } from "zod";
import {
  leerFuentes,
  porOrden,
  type Familia,
  type Norma,
  type NormaConApartados,
} from "@/domain/contenido";
import {
  formularioApartado,
  formularioFamilia,
  formularioItem,
  formularioNorma,
  validarFormulario,
} from "@/domain/formularios-contenido";
import * as contenido from "@/repositories/contenido";
import type { FalloEscritura, TablaContenido } from "@/repositories/contenido";
import { requireRol } from "@/services/auth";

type FilaNorma = Awaited<ReturnType<typeof contenido.listarNormas>>[number];
type FilaNormaConApartados = Awaited<ReturnType<typeof contenido.listarNormasConApartados>>[number];

function aNorma(fila: FilaNorma): Norma {
  return {
    id: fila.id,
    familiaId: fila.familia_id,
    codigo: fila.codigo,
    slug: fila.slug,
    titulo: fila.titulo,
    edicion: fila.edicion,
    tipo: fila.tipo,
    proposito: fila.proposito,
    introduccion: fila.introduccion,
    audiencia: fila.audiencia,
    perfiles: fila.perfiles,
    contenidoPrincipal: fila.contenido_principal,
    normasVinculadas: fila.normas_vinculadas,
    fuentes: leerFuentes(fila.fuentes),
    enlaceOficial: fila.enlace_oficial,
    tipoAcceso: fila.tipo_acceso as Norma["tipoAcceso"],
    enlaceVerificadoEl: fila.enlace_verificado_el,
    orden: fila.orden,
  };
}

function aNormaConApartados({ apartados, ...norma }: FilaNormaConApartados): NormaConApartados {
  return {
    ...aNorma(norma),
    apartados: apartados
      .map(({ items, ...apartado }) => ({
        ...apartado,
        items: items
          .map(({ producto_esperado, rol_responsable, ...item }) => ({
            ...item,
            productoEsperado: producto_esperado,
            rolResponsable: rol_responsable,
          }))
          .sort(porOrden),
      }))
      .sort(porOrden),
  };
}

/** Familias registradas (29110 y las que se agreguen desde administración). */
export async function listarFamilias(): Promise<Familia[]> {
  return contenido.listarFamilias();
}

/** Normas ordenadas por `orden`; con `familiaId`, solo las de esa familia. */
export async function listarNormas(familiaId?: string): Promise<Norma[]> {
  return (await contenido.listarNormas(familiaId)).map(aNorma);
}

/** Todas las normas con apartados e ítems ordenados (buscador de la biblioteca). */
export async function listarNormasConApartados(): Promise<NormaConApartados[]> {
  return (await contenido.listarNormasConApartados()).map(aNormaConApartados);
}

/**
 * Norma con sus apartados e ítems ordenados, o null si el slug no existe.
 * `cache`: la ficha la pide para el título y para la página con una sola consulta.
 */
export const obtenerNorma = cache(async (slug: string): Promise<NormaConApartados | null> => {
  const fila = await contenido.buscarNormaPorSlug(slug);
  return fila ? aNormaConApartados(fila) : null;
});

/** Norma con apartados e ítems por id (administración), o null si no existe. */
export async function obtenerNormaPorId(id: string): Promise<NormaConApartados | null> {
  if (!z.uuid().safeParse(id).success) return null;
  const fila = await contenido.buscarNormaPorId(id);
  return fila ? aNormaConApartados(fila) : null;
}

// Administración (M7, RF-15, JEA-06) ------------------------------------------
// Cada función exige el rol administrador; además RLS solo deja escribir a ese rol.

/** `ok` con el id de lo creado o cambiado, o los mensajes que debe ver la persona. */
export type ResultadoEdicion = { ok: true; id: string } | { ok: false; errores: string[] };

type Entidad = "familia" | "norma" | "apartado" | "item";

const MENSAJES: Record<Entidad, Record<FalloEscritura, string>> = {
  familia: {
    repetido: "Ya existe una familia con ese código.",
    en_uso: "No se puede eliminar: la familia todavía tiene normas. Elimínalas primero.",
    invalido: "La base rechazó los datos de la familia.",
    sin_efecto: "No se encontró la familia o no tienes permiso. Actualiza la página.",
  },
  norma: {
    repetido: "Ya existe una norma con ese código o slug.",
    en_uso: "No se puede eliminar: la norma ya tiene evaluaciones.",
    invalido: "La base rechazó los datos de la norma.",
    sin_efecto: "No se encontró la norma o no tienes permiso. Actualiza la página.",
  },
  apartado: {
    repetido: "Esta norma ya tiene un apartado con ese código.",
    en_uso: "No se puede eliminar: el apartado tiene ítems respondidos en evaluaciones.",
    invalido: "Un apartado no puede cambiar de norma: elimínalo y créalo en la otra.",
    sin_efecto: "No se encontró el apartado o no tienes permiso. Actualiza la página.",
  },
  item: {
    repetido: "Este apartado ya tiene un ítem con ese código.",
    en_uso: "No se puede eliminar: el ítem ya fue respondido en una evaluación.",
    invalido: "Un ítem no puede cambiar de apartado: elimínalo y créalo en el otro.",
    sin_efecto: "No se encontró el ítem o no tienes permiso. Actualiza la página.",
  },
};

const ID_INVALIDO: ResultadoEdicion = { ok: false, errores: ["Los datos enviados no son válidos. Actualiza la página."] };

type Escritura = { id: string } | { fallo: FalloEscritura } | FalloEscritura | null;

/** Resultado para la persona: `null` es «hecho» sobre `id`; un fallo, su mensaje. */
function resultado(entidad: Entidad, id: string, escrito: Escritura): ResultadoEdicion {
  if (escrito === null) return { ok: true, id };
  if (typeof escrito === "string") return { ok: false, errores: [MENSAJES[entidad][escrito]] };
  if ("fallo" in escrito) return { ok: false, errores: [MENSAJES[entidad][escrito.fallo]] };
  return { ok: true, id: escrito.id };
}

/**
 * Crea o cambia: exige el rol, comprueba el id (de la fila o de su padre), valida el
 * formulario con `esquema` y escribe.
 */
async function guardar<T>(
  entidad: Entidad,
  id: unknown,
  esquema: z.ZodType<T>,
  datos: unknown,
  escribir: (id: string, valores: T) => Promise<Escritura>,
): Promise<ResultadoEdicion> {
  await requireRol("administrador");
  const uuid = z.uuid().safeParse(id);
  if (!uuid.success) return ID_INVALIDO;
  const validos = validarFormulario(esquema, datos);
  if (!validos.ok) return validos;
  return resultado(entidad, uuid.data, await escribir(uuid.data, validos.datos));
}

/** Elimina; la base impide borrar lo que ya se evaluó (y una familia con normas). */
async function borrar(entidad: Entidad, tabla: TablaContenido, id: unknown) {
  await requireRol("administrador");
  const uuid = z.uuid().safeParse(id);
  if (!uuid.success) return ID_INVALIDO;
  return resultado(entidad, uuid.data, await contenido.eliminar(tabla, uuid.data));
}

/** Familias: no llevan padre, así que crearlas no necesita id. */
export async function crearFamilia(datos: unknown): Promise<ResultadoEdicion> {
  await requireRol("administrador");
  const validos = validarFormulario(formularioFamilia, datos);
  if (!validos.ok) return validos;
  return resultado("familia", "", await contenido.insertar("familias", validos.datos));
}

export const editarFamilia = (id: unknown, datos: unknown) =>
  guardar("familia", id, formularioFamilia, datos, (uuid, familia) => contenido.actualizar("familias", uuid, familia));

export const eliminarFamilia = (id: unknown) =>
  borrar("familia", "familias", id);

/** `familiaId` va aparte del formulario: es la familia elegida en la lista. */
export const crearNorma = (familiaId: unknown, datos: unknown) =>
  guardar("norma", familiaId, formularioNorma, datos, (familia, norma) => contenido.crearNorma(familia, norma));

export async function editarNorma(id: unknown, familiaId: unknown, datos: unknown): Promise<ResultadoEdicion> {
  const familia = z.uuid().safeParse(familiaId);
  if (!familia.success) return ID_INVALIDO;
  return guardar("norma", id, formularioNorma, datos, (uuid, norma) => contenido.cambiarNorma(uuid, familia.data, norma));
}

export const eliminarNorma = (id: unknown) =>
  borrar("norma", "normas", id);

/** `normaId` va aparte del formulario: un apartado nunca cambia de norma. */
export const crearApartado = (normaId: unknown, datos: unknown) =>
  guardar("apartado", normaId, formularioApartado, datos, (norma, apartado) =>
    contenido.insertar("apartados", { ...apartado, norma_id: norma }),
  );

export const editarApartado = (id: unknown, datos: unknown) =>
  guardar("apartado", id, formularioApartado, datos, (uuid, apartado) => contenido.actualizar("apartados", uuid, apartado));

export const eliminarApartado = (id: unknown) =>
  borrar("apartado", "apartados", id);

/** `apartadoId` va aparte del formulario: un ítem nunca cambia de apartado. */
export const crearItem = (apartadoId: unknown, datos: unknown) =>
  guardar("item", apartadoId, formularioItem, datos, (apartado, item) => contenido.crearItem(apartado, item));

export const editarItem = (id: unknown, datos: unknown) =>
  guardar("item", id, formularioItem, datos, (uuid, item) => contenido.cambiarItem(uuid, item));

export const eliminarItem = (id: unknown) => borrar("item", "items", id);
