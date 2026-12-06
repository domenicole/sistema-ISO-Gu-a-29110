"use server";

import { refresh } from "next/cache";
import { excedeVSE } from "@/domain/organizaciones";
import { crearOrganizacion } from "@/services/organizaciones";

export interface ValoresOrganizacion {
  nombre: string;
  numPersonas: string;
  perfilObjetivo: string;
}

export interface EstadoOrganizacion {
  error?: string;
  guardada?: string;
  /** Se guardó, pero con más personas de las de una VSE. */
  aviso?: boolean;
  /** Lo escrito, para no perderlo si hay un error. */
  valores?: ValoresOrganizacion;
}

function leerValores(datos: FormData): ValoresOrganizacion {
  const texto = (campo: string) => String(datos.get(campo) ?? "");
  return { nombre: texto("nombre"), numPersonas: texto("numPersonas"), perfilObjetivo: texto("perfilObjetivo") };
}

export async function accionCrearOrganizacion(
  _previo: EstadoOrganizacion,
  datos: FormData,
): Promise<EstadoOrganizacion> {
  const valores = leerValores(datos);
  const error = await crearOrganizacion(valores);
  if (error) return { error, valores };
  refresh();
  return { guardada: valores.nombre.trim(), aviso: excedeVSE(Number(valores.numPersonas)) };
}
