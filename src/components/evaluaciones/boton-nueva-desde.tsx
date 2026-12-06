"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { accionNuevaDesdeAnterior } from "./acciones";

/** Inicia la siguiente evaluación copiando las respuestas de esta, ya cerrada (RF-14). */
export function BotonNuevaDesde({ evaluacionId }: { evaluacionId: string }) {
  const [estado, accion, pendiente] = useActionState(accionNuevaDesdeAnterior, {});

  return (
    <form action={accion} className="flex flex-col items-start gap-2">
      <input type="hidden" name="id" value={evaluacionId} />
      <Button type="submit" disabled={pendiente}>
        Nueva evaluación desde esta
      </Button>
      {/* Siempre presente para que los lectores de pantalla anuncien el mensaje. */}
      <p role="alert" className="text-body-sm text-on-danger-container empty:hidden">
        {estado.error}
      </p>
    </form>
  );
}
