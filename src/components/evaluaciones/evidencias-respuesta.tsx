"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { MensajeError } from "@/components/ui/estados";
import { EnlaceExterno } from "@/components/ui/enlace-externo";
import { Input } from "@/components/ui/input";
import { EXTENSIONES_ACEPTADAS, nombreDeRuta, problemaDelArchivo, tipoDeArchivo } from "@/domain/evidencias";
import type { Respuesta } from "@/services/evaluaciones";
import type { Evidencia } from "@/services/evidencias";
import {
  accionAgregarEnlace,
  accionEliminarEvidencia,
  accionPrepararSubida,
  accionRegistrarArchivo,
  type EstadoDetalle,
} from "./acciones";

/** Un archivo se abre con una URL firmada que se pide al pulsar; un enlace, directo. */
const destino = (evidencia: Evidencia) =>
  evidencia.tipo === "archivo" ? `/evaluaciones/evidencias/${evidencia.id}` : evidencia.ruta;

const nombre = (evidencia: Evidencia) =>
  evidencia.descripcion || (evidencia.tipo === "archivo" ? nombreDeRuta(evidencia.ruta) : evidencia.ruta);

/**
 * Sube el archivo directo al bucket privado con una URL firmada: al servidor solo van
 * el nombre y el tamaño (las Server Actions admiten como máximo 1 MB).
 */
async function subirArchivo(respuestaId: string, datos: FormData): Promise<EstadoDetalle> {
  const archivo = datos.get("archivo");
  if (!(archivo instanceof File) || archivo.size === 0) return { error: "Elige un archivo." };
  const problema = problemaDelArchivo(archivo.name, archivo.size);
  if (problema) return { error: problema };

  const subida = await accionPrepararSubida({ respuestaId, nombre: archivo.name, bytes: archivo.size });
  if ("error" in subida) return { error: subida.error };

  // El tipo sale de la extensión: el bucket solo acepta los tipos permitidos.
  const cuerpo = new FormData();
  cuerpo.append("cacheControl", "3600");
  cuerpo.append("", new File([archivo], archivo.name, { type: tipoDeArchivo(archivo.name)! }));
  const respuesta = await fetch(subida.url, { method: "PUT", headers: { "x-upsert": "false" }, body: cuerpo }).catch(
    () => null,
  );
  if (!respuesta?.ok) return { error: "No se pudo subir el archivo. Revisa la conexión e inténtalo de nuevo." };

  const error = await accionRegistrarArchivo({
    respuestaId,
    ruta: subida.ruta,
    descripcion: String(datos.get("descripcion") ?? ""),
  });
  return error ? { error } : { guardado: true };
}

function NuevoArchivo({ respuestaId }: { respuestaId: string }) {
  const [estado, accion, pendiente] = useActionState(
    (_previo: EstadoDetalle, datos: FormData) => subirArchivo(respuestaId, datos),
    {},
  );
  return (
    <form action={accion} className="flex flex-col gap-3">
      <div className="grid items-start gap-3 md:grid-cols-2">
        <Input
          etiqueta="Archivo"
          ayuda="Hasta 5 MB: PDF, PNG, JPG, WEBP, TXT, CSV, DOCX, XLSX o PPTX."
          name="archivo"
          type="file"
          required
          accept={EXTENSIONES_ACEPTADAS}
          className="py-1.5"
        />
        <Input etiqueta="Descripción del archivo" name="descripcion" maxLength={200} autoComplete="off" />
      </div>
      {estado.error ? <MensajeError titulo={estado.error} /> : null}
      {/* Siempre presente para que los lectores de pantalla anuncien la confirmación. */}
      <p role="status" className="text-body-md text-on-surface empty:hidden">
        {estado.guardado ? "Archivo subido." : null}
      </p>
      <div>
        <Button type="submit" variante="secundario" disabled={pendiente}>
          {pendiente ? "Subiendo…" : "Subir archivo"}
        </Button>
      </div>
    </form>
  );
}

function QuitarEvidencia({ evidencia }: { evidencia: Evidencia }) {
  const [estado, accion, pendiente] = useActionState(accionEliminarEvidencia, {});
  return (
    <form action={accion} className="flex flex-col items-end gap-1">
      <input type="hidden" name="id" value={evidencia.id} />
      <Button
        type="submit"
        variante="fantasma"
        disabled={pendiente}
        aria-label={`Quitar evidencia ${nombre(evidencia)}`}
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
                <EnlaceExterno
                  href={destino(evidencia)}
                  className="break-all text-corporate underline hover:text-corporate-hover"
                >
                  {nombre(evidencia)}
                </EnlaceExterno>
                <span className="break-all text-body-sm text-secondary-text">
                  {evidencia.tipo === "archivo" ? `Archivo · ${nombreDeRuta(evidencia.ruta)}` : `Enlace · ${evidencia.ruta}`}
                </span>
              </span>
              {editable ? <QuitarEvidencia evidencia={evidencia} /> : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-body-md text-secondary-text">Sin evidencias registradas.</p>
      )}
      {editable ? (
        <>
          <NuevoArchivo respuestaId={respuesta.id} />
          <NuevoEnlace respuestaId={respuesta.id} />
        </>
      ) : null}
    </section>
  );
}
