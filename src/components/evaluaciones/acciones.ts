"use server";

import { refresh } from "next/cache";
import { guardarDetalle, responderItem } from "@/services/evaluaciones";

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
