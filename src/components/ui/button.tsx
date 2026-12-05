import type { ButtonHTMLAttributes } from "react";

export type VarianteBoton = "primario" | "secundario" | "fantasma" | "peligro";

const VARIANTES: Record<VarianteBoton, string> = {
  primario: "bg-corporate text-on-corporate hover:bg-corporate-hover",
  secundario: "border border-border-strong bg-surface text-on-surface hover:bg-surface-subtle",
  fantasma: "text-corporate hover:bg-light-blue",
  peligro:
    "border border-danger bg-danger-container text-on-danger-container hover:border-on-danger-container",
};

/**
 * Clases de botón. Úsalas también en enlaces (`<Link className={estilosBoton()}>`)
 * para que una navegación se vea como botón sin dejar de ser un enlace.
 */
export function estilosBoton(variante: VarianteBoton = "primario", className = "") {
  return `inline-flex h-10 items-center justify-center gap-2 rounded px-4 text-label-lg whitespace-nowrap transition-colors duration-120 ease-state-change disabled:cursor-not-allowed disabled:opacity-60 ${VARIANTES[variante]} ${className}`;
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: VarianteBoton;
}

/** Botón accesible; por defecto `type="button"` para no enviar formularios sin querer. */
export function Button({ variante = "primario", className, type = "button", ...props }: ButtonProps) {
  return <button type={type} className={estilosBoton(variante, className)} {...props} />;
}
