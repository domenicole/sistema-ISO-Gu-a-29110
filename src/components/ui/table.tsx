import { useId, type ReactNode, type TdHTMLAttributes, type ThHTMLAttributes } from "react";

/**
 * Tabla accesible. El `titulo` va como <caption> (visible u oculto) y nombra
 * la zona desplazable, que recibe foco para recorrerla con el teclado en móvil.
 */
export function Table({
  titulo,
  ocultarTitulo = false,
  children,
}: {
  titulo: string;
  ocultarTitulo?: boolean;
  children: ReactNode;
}) {
  const idTitulo = useId();
  return (
    <div
      role="region"
      aria-labelledby={idTitulo}
      tabIndex={0}
      className="overflow-x-auto rounded-lg border border-border bg-surface shadow-card"
    >
      <table className="w-full border-collapse text-left text-body-md text-on-surface">
        <caption
          id={idTitulo}
          className={
            ocultarTitulo
              ? "sr-only"
              : "px-4 py-3 text-left font-headline text-title-lg text-on-surface"
          }
        >
          {titulo}
        </caption>
        {children}
      </table>
    </div>
  );
}

/** Celda de encabezado; `scope="col"` por defecto. */
export function Th({ className = "", scope = "col", ...props }: ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th
      scope={scope}
      className={`border-b border-border bg-surface-subtle px-4 py-3 text-label-md text-on-surface-subtle ${className}`}
      {...props}
    />
  );
}

/** Celda de datos con el espaciado y separador del sistema de diseño. */
export function Td({ className = "", ...props }: TdHTMLAttributes<HTMLTableCellElement>) {
  return <td className={`border-b border-border px-4 py-3 align-top ${className}`} {...props} />;
}
