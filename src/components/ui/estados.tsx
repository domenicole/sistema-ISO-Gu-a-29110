import type { ReactNode } from "react";
import { Button } from "./button";
import { Icono } from "./icono";

/** Indicador de carga anunciado a los lectores de pantalla (role="status"). */
export function Cargando({ texto = "Cargando…" }: { texto?: string }) {
  return (
    <div role="status" className="flex items-center justify-center gap-2 py-12 text-body-md text-secondary-text">
      <Icono nombre="loader-circle" className="size-5 animate-spin text-corporate" />
      {texto}
    </div>
  );
}

/** Bloque gris animado para reservar el espacio del contenido mientras carga. */
export function Esqueleto({ className = "h-4 w-full" }: { className?: string }) {
  return <div aria-hidden="true" className={`animate-pulse rounded bg-neutral-container ${className}`} />;
}

/**
 * Mensaje de error o aviso con icono y texto (no depende solo del color).
 * `role="alert"` lo anuncia en cuanto aparece. Con `alReintentar` muestra «Reintentar».
 */
export function MensajeError({
  titulo,
  children,
  alReintentar,
}: {
  titulo: string;
  children?: ReactNode;
  alReintentar?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-lg border border-danger bg-danger-container p-4 text-on-danger-container"
    >
      <Icono nombre="circle-alert" className="mt-0.5 size-5" />
      <div className="flex flex-col gap-2">
        <p className="text-title-md">{titulo}</p>
        {children ? <div className="text-body-md">{children}</div> : null}
        {alReintentar ? (
          <div>
            <Button variante="secundario" onClick={alReintentar}>
              Reintentar
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

/** Estado vacío: sin resultados o sin datos todavía. */
export function SinResultados({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border-strong p-8 text-center">
      <Icono nombre="search-x" className="size-6 text-secondary-text" />
      <p className="text-title-md text-on-surface">{titulo}</p>
      {children ? <div className="text-body-sm text-secondary-text">{children}</div> : null}
    </div>
  );
}

/** Encabezado estándar de página: h1, descripción y acciones. */
export function EncabezadoPagina({
  titulo,
  descripcion,
  acciones,
}: {
  titulo: string;
  descripcion?: string;
  acciones?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex flex-col gap-1">
        <h1 className="font-headline text-headline-lg text-on-surface">{titulo}</h1>
        {descripcion ? <p className="text-body-lg text-on-surface-subtle">{descripcion}</p> : null}
      </div>
      {acciones ? <div className="flex flex-wrap gap-3">{acciones}</div> : null}
    </header>
  );
}
