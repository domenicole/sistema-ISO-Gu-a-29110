"use client";

import { useActionState, useId } from "react";
import { Button } from "@/components/ui/button";
import { MensajeError } from "@/components/ui/estados";
import { Input } from "@/components/ui/input";
import { LIMITE_VSE } from "@/domain/organizaciones";
import type { Organizacion } from "@/services/organizaciones";
import { accionGuardarOrganizacion } from "./acciones";

/**
 * Alta o edición de una organización o proyecto (RF-05). `perfiles` sugiere los
 * perfiles de las normas registradas, pero se admite cualquier texto (extensibilidad).
 */
export function FormularioOrganizacion({
  perfiles,
  organizacion,
}: {
  perfiles: string[];
  /** Si se indica, el formulario edita esta organización. */
  organizacion?: Organizacion;
}) {
  const [estado, accion, pendiente] = useActionState(accionGuardarOrganizacion, {});
  const idPerfiles = useId();
  const valores = estado.valores ?? {
    nombre: organizacion?.nombre,
    numPersonas: organizacion?.numPersonas.toString(),
    perfilObjetivo: organizacion?.perfilObjetivo,
  };

  return (
    <form action={accion} className="flex flex-col gap-4">
      {organizacion ? <input type="hidden" name="id" value={organizacion.id} /> : null}
      <div className="grid items-start gap-4 md:grid-cols-3">
        <Input
          etiqueta="Nombre"
          name="nombre"
          autoComplete="organization"
          required
          maxLength={120}
          defaultValue={valores.nombre}
        />
        <Input
          etiqueta="Número de personas"
          ayuda={`Hasta ${LIMITE_VSE} se considera una entidad muy pequeña (VSE).`}
          name="numPersonas"
          type="number"
          inputMode="numeric"
          required
          min={1}
          step={1}
          defaultValue={valores.numPersonas}
        />
        <Input
          etiqueta="Perfil objetivo"
          ayuda="Elige uno sugerido o escribe otro."
          name="perfilObjetivo"
          list={idPerfiles}
          maxLength={60}
          defaultValue={valores.perfilObjetivo}
        />
        <datalist id={idPerfiles}>
          {perfiles.map((perfil) => (
            <option key={perfil} value={perfil} />
          ))}
        </datalist>
      </div>

      {estado.error ? <MensajeError titulo={estado.error} /> : null}
      {/* Siempre presente para que los lectores de pantalla anuncien la confirmación. */}
      <p role="status" className="text-body-md text-on-surface empty:hidden">
        {estado.guardada
          ? organizacion
            ? "Cambios guardados."
            : `Organización registrada: ${estado.guardada}.`
          : null}
        {estado.aviso ? ` Tiene más de ${LIMITE_VSE} personas: ya no se considera VSE.` : null}
      </p>

      <div>
        <Button type="submit" disabled={pendiente}>
          {pendiente ? "Guardando…" : organizacion ? "Guardar cambios" : "Registrar organización"}
        </Button>
      </div>
    </form>
  );
}
