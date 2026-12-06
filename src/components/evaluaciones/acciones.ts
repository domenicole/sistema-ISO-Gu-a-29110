"use server";

import { refresh } from "next/cache";
import { responderItem } from "@/services/evaluaciones";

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
