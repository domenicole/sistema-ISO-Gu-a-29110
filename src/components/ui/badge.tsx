import type { ReactNode } from "react";

export type TonoBadge = "exito" | "advertencia" | "peligro" | "neutral" | "info";

const TONOS: Record<TonoBadge, { fondo: string; punto: string }> = {
  exito: { fondo: "bg-success-container text-on-success-container", punto: "bg-success" },
  advertencia: { fondo: "bg-warning-container text-on-warning-container", punto: "bg-warning" },
  peligro: { fondo: "bg-danger-container text-on-danger-container", punto: "bg-danger" },
  neutral: { fondo: "bg-neutral-container text-on-neutral-container", punto: "bg-neutral" },
  info: { fondo: "bg-light-blue text-on-light-blue", punto: "bg-corporate" },
};

/**
 * Insignia de estado. El color es semántico pero nunca el único indicador:
 * el texto (p. ej. «En progreso», «No cumple») siempre va visible.
 */
export function Badge({ tono = "neutral", children }: { tono?: TonoBadge; children: ReactNode }) {
  const { fondo, punto } = TONOS[tono];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-label-md whitespace-nowrap ${fondo}`}
    >
      <span aria-hidden="true" className={`size-1.5 rounded-full ${punto}`} />
      {children}
    </span>
  );
}
