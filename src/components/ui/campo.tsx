import { useId, type ReactNode } from "react";
import { Icono } from "./icono";

/** Clases compartidas por Input y Select. El borde neutral da 3:1 contra el fondo (WCAG 1.4.11). */
export const estilosControl =
  "h-10 w-full rounded border border-neutral bg-surface px-3 text-body-md text-on-surface placeholder:text-secondary-text aria-invalid:border-danger disabled:cursor-not-allowed disabled:bg-surface-subtle";

export interface PropsCampo {
  etiqueta: string;
  /** Texto de ayuda bajo la etiqueta. */
  ayuda?: string;
  /** Mensaje de validación; marca el control como inválido. */
  error?: string;
  id?: string;
}

/**
 * Envoltura de un control de formulario: etiqueta visible, ayuda y error
 * enlazados con aria-describedby para los lectores de pantalla.
 */
export function Campo({
  etiqueta,
  ayuda,
  error,
  id,
  children,
}: PropsCampo & { children: (props: { id: string; describedBy?: string }) => ReactNode }) {
  const generado = useId();
  const idControl = id ?? generado;
  const idAyuda = ayuda ? `${idControl}-ayuda` : undefined;
  const idError = error ? `${idControl}-error` : undefined;
  const describedBy = [idAyuda, idError].filter(Boolean).join(" ") || undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={idControl} className="text-label-lg text-on-surface">
        {etiqueta}
      </label>
      {ayuda ? (
        <p id={idAyuda} className="text-body-sm text-secondary-text">
          {ayuda}
        </p>
      ) : null}
      {children({ id: idControl, describedBy })}
      {error ? (
        <p id={idError} className="flex items-center gap-1.5 text-body-sm text-on-danger-container">
          <Icono nombre="circle-alert" className="size-4 text-danger" />
          {error}
        </p>
      ) : null}
    </div>
  );
}
