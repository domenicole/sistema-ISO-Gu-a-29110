"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { accionCerrarEvaluacion } from "./acciones";

/** Cierra la evaluación, con confirmación: después queda de solo lectura (RF-14). */
export function BotonCerrar({ evaluacionId }: { evaluacionId: string }) {
  const [estado, accion, pendiente] = useActionState(accionCerrarEvaluacion, {});

  return (
    <form
      action={accion}
      onSubmit={(evento) => {
        const aviso = "¿Cerrar la evaluación? Quedará de solo lectura con su porcentaje y estado actuales.";
        if (!window.confirm(aviso)) evento.preventDefault();
      }}
      className="flex flex-col items-start gap-2"
    >
      <input type="hidden" name="id" value={evaluacionId} />
      <Button type="submit" variante="secundario" disabled={pendiente}>
        Cerrar evaluación
      </Button>
      {/* Siempre presente para que los lectores de pantalla anuncien el mensaje. */}
      <p role="alert" className="text-body-sm text-on-danger-container empty:hidden">
        {estado.error}
      </p>
    </form>
  );
}
