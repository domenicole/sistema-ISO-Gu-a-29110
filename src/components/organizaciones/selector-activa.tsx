"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { accionElegirActiva } from "./acciones";

/**
 * Elige la organización con la que se evalúa al pulsar «Evaluar» en una ficha.
 * Con `norma` (slug), al elegirla abre directamente la lista de verificación.
 */
export function SelectorActiva({
  organizaciones,
  activaId,
  norma,
}: {
  organizaciones: { id: string; nombre: string }[];
  activaId?: string;
  norma?: string;
}) {
  const [estado, accion, pendiente] = useActionState(accionElegirActiva, {});

  return (
    <form action={accion} className="flex flex-col gap-3 sm:flex-row sm:items-end">
      {norma ? <input type="hidden" name="norma" value={norma} /> : null}
      <div className="sm:w-80">
        {/* key: tras guardar, el <select> se vuelve a montar con la organización real. */}
        <Select
          key={activaId}
          etiqueta="Organización activa"
          name="id"
          required
          vacia="Selecciona una organización"
          opciones={organizaciones.map(({ id, nombre }) => ({ valor: id, etiqueta: nombre }))}
          defaultValue={activaId ?? ""}
        />
      </div>
      <div>
        <Button type="submit" variante="secundario" disabled={pendiente}>
          {norma ? "Usar y evaluar" : "Usar como activa"}
        </Button>
      </div>
      {/* Siempre presente para que los lectores de pantalla anuncien el mensaje. */}
      <p role="alert" className="text-body-sm text-on-danger-container empty:hidden">
        {estado.mensaje}
      </p>
    </form>
  );
}
