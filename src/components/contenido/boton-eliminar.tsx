"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { accionEliminar, type EntidadEliminable } from "./acciones";

/**
 * Elimina tras confirmar. Si la base lo impide (p. ej. la norma ya tiene evaluaciones)
 * muestra el motivo junto al botón.
 */
export function BotonEliminar({
  entidad,
  id,
  nombre,
  volver = false,
}: {
  entidad: EntidadEliminable;
  id: string;
  /** Lo que se elimina, p. ej. «la norma ISO/IEC 25010». */
  nombre: string;
  /** Tras eliminar, volver a la lista de contenido. */
  volver?: boolean;
}) {
  const [estado, accion, pendiente] = useActionState(accionEliminar, {});

  return (
    <form
      action={accion}
      onSubmit={(evento) => {
        if (!window.confirm(`¿Eliminar ${nombre}? No se puede deshacer.`)) evento.preventDefault();
      }}
      className="flex flex-col items-start gap-2"
    >
      <input type="hidden" name="entidad" value={entidad} />
      <input type="hidden" name="id" value={id} />
      {volver ? <input type="hidden" name="volver" value="1" /> : null}
      <Button type="submit" variante="peligro" disabled={pendiente} aria-label={`Eliminar ${nombre}`}>
        {pendiente ? "Eliminando…" : "Eliminar"}
      </Button>
      <p role="alert" className="max-w-80 text-body-sm text-on-danger-container empty:hidden">
        {estado.errores?.join(" ")}
      </p>
    </form>
  );
}
