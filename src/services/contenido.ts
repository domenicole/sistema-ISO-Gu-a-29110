// Servicio de contenido (contrato de CONTEXTO, sección 8): biblioteca, fichas y listas
// de verificación leen las normas desde aquí. Convierte las filas a los tipos del dominio.
import { cache } from "react";
import {
  leerFuentes,
  porOrden,
  type Familia,
  type Norma,
  type NormaConApartados,
} from "@/domain/contenido";
import * as contenido from "@/repositories/contenido";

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
