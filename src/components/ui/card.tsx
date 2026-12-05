import Link from "next/link";
import type { ReactNode } from "react";
import { Icono, type NombreIcono } from "./icono";

const base = "rounded-lg border border-border bg-surface shadow-card";

/**
 * Tarjeta de contenido. Con `titulo` se presenta como sección con encabezado;
 * `nivel` ajusta el encabezado a la jerarquía de la página (h2 por defecto).
 */
export function Card({
  titulo,
  descripcion,
  acciones,
  nivel = 2,
  className = "",
  children,
}: {
  titulo?: string;
  descripcion?: string;
  acciones?: ReactNode;
  nivel?: 2 | 3;
  className?: string;
  children?: ReactNode;
}) {
  const Encabezado = nivel === 2 ? "h2" : "h3";
  return (
    <section className={`${base} flex flex-col gap-4 p-6 ${className}`}>
      {titulo ? (
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <Encabezado className="font-headline text-title-lg text-on-surface">{titulo}</Encabezado>
            {descripcion ? <p className="text-body-sm text-secondary-text">{descripcion}</p> : null}
          </div>
          {acciones}
        </header>
      ) : null}
      {children}
    </section>
  );
}

/** Tarjeta que es un enlace completo (acceso rápido); todo el bloque es clicable. */
export function CardEnlace({
  href,
  titulo,
  descripcion,
  icono,
}: {
  href: string;
  titulo: string;
  descripcion: string;
  icono: NombreIcono;
}) {
  return (
    <Link
      href={href}
      className={`${base} flex items-center justify-between gap-4 p-4 transition-colors duration-120 ease-state-change hover:border-corporate`}
    >
      <span className="flex items-center gap-3">
        <span className="inline-flex size-10 items-center justify-center rounded bg-light-blue text-corporate">
          <Icono nombre={icono} className="size-5" />
        </span>
        <span className="flex flex-col">
          <span className="text-title-md text-on-surface">{titulo}</span>
          <span className="text-body-sm text-secondary-text">{descripcion}</span>
        </span>
      </span>
      <Icono nombre="chevron-right" className="size-4 text-secondary-text" />
    </Link>
  );
}
