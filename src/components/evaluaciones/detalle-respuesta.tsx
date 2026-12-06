"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Campo } from "@/components/ui/campo";
import { MensajeError } from "@/components/ui/estados";
import { Input } from "@/components/ui/input";
import type { Respuesta } from "@/services/evaluaciones";
import { accionGuardarDetalle } from "./acciones";

const AREA =
  "min-h-20 w-full rounded border border-neutral bg-surface px-3 py-2 text-body-md text-on-surface placeholder:text-secondary-text";

function AreaTexto({ etiqueta, ayuda, name, defaultValue }: { etiqueta: string; ayuda?: string; name: string; defaultValue: string }) {
  return (
    <Campo etiqueta={etiqueta} ayuda={ayuda}>
      {({ id, describedBy }) => (
        <textarea
          id={id}
          name={name}
          aria-describedby={describedBy}
          maxLength={2000}
          rows={3}
          defaultValue={defaultValue}
          className={AREA}
        />
      )}
    </Campo>
  );
}

/**
 * Detalle de una respuesta (RF-08, RF-12): quién responde, para cuándo, qué se observó y,
 * si es una brecha (P o NC), qué acción de mejora se propone.
 */
export function DetalleRespuesta({ respuesta }: { respuesta: Respuesta }) {
  const [estado, accion, pendiente] = useActionState(accionGuardarDetalle, {});
  const esBrecha = respuesta.valor === "P" || respuesta.valor === "NC";

  return (
    <form action={accion} className="flex flex-col gap-4">
      <input type="hidden" name="respuestaId" value={respuesta.id} />
      <div className="grid items-start gap-4 md:grid-cols-2">
        <Input
          etiqueta="Responsable"
          name="responsable"
          maxLength={120}
          autoComplete="off"
          defaultValue={respuesta.responsable}
        />
        <Input etiqueta="Fecha" name="fecha" type="date" defaultValue={respuesta.fecha ?? ""} />
        <AreaTexto etiqueta="Observación" name="observacion" defaultValue={respuesta.observacion} />
        <AreaTexto
          etiqueta="Acción de mejora"
          ayuda={esBrecha ? "Es una brecha: indica cómo se va a cerrar." : "Solo hace falta en ítems P o NC."}
          name="accionMejora"
          defaultValue={respuesta.accionMejora}
        />
      </div>
      {estado.error ? <MensajeError titulo={estado.error} /> : null}
      {/* Siempre presente para que los lectores de pantalla anuncien la confirmación. */}
      <p role="status" className="text-body-md text-on-surface empty:hidden">
        {estado.guardado ? "Detalle guardado." : null}
      </p>
      <div>
        <Button type="submit" variante="secundario" disabled={pendiente}>
          {pendiente ? "Guardando…" : "Guardar detalle"}
        </Button>
      </div>
    </form>
  );
}
