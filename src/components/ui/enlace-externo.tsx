import type { ReactNode } from "react";

/**
 * Enlace a otro sitio: se abre en una pestaña nueva, sin dar acceso a esta página
 * (noopener) y avisándolo a los lectores de pantalla.
 */
export function EnlaceExterno({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {children}
      <span className="sr-only"> (se abre en una pestaña nueva)</span>
    </a>
  );
}
