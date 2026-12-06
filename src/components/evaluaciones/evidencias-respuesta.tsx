"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { MensajeError } from "@/components/ui/estados";
import { EnlaceExterno } from "@/components/ui/enlace-externo";
import { Input } from "@/components/ui/input";
import type { Respuesta } from "@/services/evaluaciones";
import type { Evidencia } from "@/services/evidencias";
import { accionAgregarEnlace, accionEliminarEvidencia } from "./acciones";

function QuitarEvidencia({ evidencia }: { evidencia: Evidencia }) {
  const [estado, accion, pendiente] = useActionState(accionEliminarEvidencia, {});
  return (
    <form action={accion} className="flex flex-col items-end gap-1">
      <input type="hidden" name="id" value={evidencia.id} />
      <Button
        type="submit"
        variante="fantasma"
        disabled={pendiente}
        aria-label={`Quitar evidencia ${evidencia.descripcion || evidencia.ruta}`}
      >
        Quitar
      </Button>
      <p role="alert" className="text-body-sm text-on-danger-container empty:hidden">
        {estado.error}
      </p>
    </form>
  );
}

function NuevoEnlace({ respuestaId }: { respuestaId: string }) {
  const [estado, accion, pendiente] = useActionState(accionAgregarEnlace, {});
  return (
    <form action={accion} className="flex flex-col gap-3">
      <input type="hidden" name="respuestaId" value={respuestaId} />
      <div className="grid items-start gap-3 md:grid-cols-2">
        <Input etiqueta="Enlace" name="url" type="url" required placeholder="https://…" />
        <Input etiqueta="Descripción del enlace" name="descripcion" maxLength={200} autoComplete="off" />
      </div>
      {estado.error ? <MensajeError titulo={estado.error} /> : null}
      <div>
        <Button type="submit" variante="secundario" disabled={pendiente}>
          {pendiente ? "Agregando…" : "Agregar enlace"}
        </Button>
      </div>
    </form>
  );
}

/** Evidencias de una respuesta (RF-08): la lista y, si es `editable`, agregar o quitar. */
export function EvidenciasRespuesta({ respuesta, editable }: { respuesta: Respuesta; editable: boolean }) {
  return (
    <section className="flex flex-col gap-3">
      <h4 className="text-title-md text-on-surface">Evidencias</h4>
      {respuesta.evidencias.length > 0 ? (
        <ul className="flex flex-col divide-y divide-border rounded border border-border">
          {respuesta.evidencias.map((evidencia) => (
            <li key={evidencia.id} className="flex items-start justify-between gap-3 px-3 py-2">
              <span className="flex min-w-0 flex-col">
                <EnlaceExterno href={evidencia.ruta} className="break-all text-corporate underline hover:text-corporate-hover">
                  {evidencia.descripcion || evidencia.ruta}
                </EnlaceExterno>
                {evidencia.descripcion ? (
                  <span className="break-all text-body-sm text-secondary-text">{evidencia.ruta}</span>
                ) : null}
              </span>
              {editable ? <QuitarEvidencia evidencia={evidencia} /> : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-body-md text-secondary-text">Sin evidencias registradas.</p>
      )}
      {editable ? <NuevoEnlace respuestaId={respuesta.id} /> : null}
    </section>
  );
}
