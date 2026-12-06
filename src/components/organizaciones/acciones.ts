"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { excedeVSE } from "@/domain/organizaciones";
import { abrirEvaluacion } from "@/services/evaluaciones";
import {
  crearOrganizacion,
  editarOrganizacion,
  elegirOrganizacionActiva,
  eliminarOrganizacion,
} from "@/services/organizaciones";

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

export interface EstadoCambio {
  mensaje?: string;
}

function leerValores(datos: FormData): ValoresOrganizacion {
  const texto = (campo: string) => String(datos.get(campo) ?? "");
  return { nombre: texto("nombre"), numPersonas: texto("numPersonas"), perfilObjetivo: texto("perfilObjetivo") };
}

/** Registra la organización o, si el formulario trae `id`, guarda sus cambios. */
export async function accionGuardarOrganizacion(
  _previo: EstadoOrganizacion,
  datos: FormData,
): Promise<EstadoOrganizacion> {
  const valores = leerValores(datos);
  const id = datos.get("id");
  const error = id === null ? await crearOrganizacion(valores) : await editarOrganizacion(id, valores);
  if (error) return { error, valores };
  refresh();
  return { guardada: valores.nombre.trim(), aviso: excedeVSE(Number(valores.numPersonas)) };
}

export async function accionEliminarOrganizacion(_previo: EstadoCambio, datos: FormData): Promise<EstadoCambio> {
  const mensaje = await eliminarOrganizacion(datos.get("id"));
  if (mensaje) return { mensaje };
  redirect("/organizaciones");
}

/** Elige la organización activa; si se llegó desde «Evaluar», sigue a la lista de verificación. */
export async function accionElegirActiva(_previo: EstadoCambio, datos: FormData): Promise<EstadoCambio> {
  const id = datos.get("id");
  const mensaje = await elegirOrganizacionActiva(id);
  if (mensaje) return { mensaje };

  const norma = datos.get("norma");
  if (norma !== null) {
    const resultado = await abrirEvaluacion(norma, id);
    if ("evaluacionId" in resultado) redirect(`/evaluaciones/${resultado.evaluacionId}`);
  }
  refresh();
  return {};
}
