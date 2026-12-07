"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { cerrarEvaluacion, guardarDetalle, nuevaDesdeAnterior, responderItem } from "@/services/evaluaciones";
import { agregarEnlace, eliminarEvidencia, prepararSubida, registrarArchivo, type Subida } from "@/services/evidencias";

export interface EstadoDetalle {
  error?: string;
  guardado?: boolean;
}

/** Guarda la opción pulsada en un ítem. Devuelve null si guardó, o el mensaje de error. */
export async function accionResponder(datos: FormData): Promise<string | null> {
  const mensaje = await responderItem({
    evaluacionId: datos.get("evaluacionId"),
    itemId: datos.get("itemId"),
    valor: datos.get("valor"),
  });
  if (!mensaje) refresh();
  return mensaje;
}

export async function accionGuardarDetalle(_previo: EstadoDetalle, datos: FormData): Promise<EstadoDetalle> {
  const texto = (campo: string) => datos.get(campo) ?? "";
  const error = await guardarDetalle({
    respuestaId: datos.get("respuestaId"),
    observacion: texto("observacion"),
    responsable: texto("responsable"),
    fecha: texto("fecha"),
    accionMejora: texto("accionMejora"),
  });
  if (error) return { error };
  refresh();
  return { guardado: true };
}

/** Cierra la evaluación; la página se vuelve a pintar en solo lectura. */
export async function accionCerrarEvaluacion(_previo: EstadoDetalle, datos: FormData): Promise<EstadoDetalle> {
  const error = await cerrarEvaluacion(datos.get("id"));
  if (error) return { error };
  refresh();
  return {};
}

/** Inicia la siguiente evaluación a partir de una cerrada y lleva a ella. */
export async function accionNuevaDesdeAnterior(_previo: EstadoDetalle, datos: FormData): Promise<EstadoDetalle> {
  const resultado = await nuevaDesdeAnterior(datos.get("id"));
  if ("error" in resultado) return resultado;
  redirect(`/evaluaciones/${resultado.evaluacionId}`);
}

export async function accionAgregarEnlace(_previo: EstadoDetalle, datos: FormData): Promise<EstadoDetalle> {
  const error = await agregarEnlace({
    respuestaId: datos.get("respuestaId"),
    url: datos.get("url") ?? "",
    descripcion: datos.get("descripcion") ?? "",
  });
  if (error) return { error };
  refresh();
  return { guardado: true };
}

export async function accionEliminarEvidencia(_previo: EstadoDetalle, datos: FormData): Promise<EstadoDetalle> {
  const error = await eliminarEvidencia(datos.get("id"));
  if (error) return { error };
  refresh();
  return {};
}

/** Pide la URL firmada para subir un archivo. Solo viajan nombre y tamaño, no el archivo. */
export async function accionPrepararSubida(datos: { respuestaId: string; nombre: string; bytes: number }): Promise<Subida> {
  return prepararSubida(datos);
}

export async function accionRegistrarArchivo(datos: {
  respuestaId: string;
  ruta: string;
  descripcion: string;
}): Promise<string | null> {
  const error = await registrarArchivo(datos);
  if (!error) refresh();
  return error;
}
