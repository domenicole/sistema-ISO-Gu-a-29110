"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { accionEliminarOrganizacion } from "./acciones";

/** Baja de una organización, con confirmación. La base impide borrar una con evaluaciones. */
export function BotonEliminar({ id, nombre }: { id: string; nombre: string }) {
  const [estado, accion, pendiente] = useActionState(accionEliminarOrganizacion, {});

  return (
    <form
      action={accion}
      onSubmit={(evento) => {
        if (!window.confirm(`¿Eliminar «${nombre}»? No se puede deshacer.`)) evento.preventDefault();
      }}
      className="flex flex-col items-start gap-2"
    >
      <input type="hidden" name="id" value={id} />
      <Button type="submit" variante="peligro" disabled={pendiente}>
        Eliminar organización
      </Button>
      {/* Siempre presente para que los lectores de pantalla anuncien el mensaje. */}
      <p role="alert" className="text-body-sm text-on-danger-container empty:hidden">
        {estado.mensaje}
      </p>
    </form>
  );
}
