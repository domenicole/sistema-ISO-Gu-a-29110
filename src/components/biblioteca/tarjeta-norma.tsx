import Link from "next/link";
import type { ReactNode } from "react";
import type { Norma } from "@/domain/contenido";

/**
 * Tarjeta de una norma que abre su ficha. El enlace está en el título (texto corto
 * para lectores de pantalla) y se extiende a toda la tarjeta con un pseudo-elemento.
 */
export function TarjetaNorma({
  norma,
  nivel = 3,
  children,
}: {
  norma: Norma;
  nivel?: 3 | 4;
  children?: ReactNode;
}) {
  const Titulo = nivel === 3 ? "h3" : "h4";
  return (
    <article className="relative flex flex-col gap-2 rounded-lg border border-border bg-surface p-5 shadow-card transition-colors duration-120 ease-state-change focus-within:border-corporate hover:border-corporate">
      <p className="font-mono text-mono-sm text-corporate">{norma.codigo}</p>
      <Titulo className="font-headline text-title-lg text-on-surface">
        <Link
          href={`/normas/${norma.slug}`}
          className="after:absolute after:inset-0 after:rounded-lg focus-visible:outline-none"
        >
          {norma.titulo}
        </Link>
      </Titulo>
      {norma.proposito ? <p className="line-clamp-2 text-body-sm text-on-surface-subtle">{norma.proposito}</p> : null}
      <p className="text-label-md text-secondary-text">
        Edición {norma.edicion}
        {norma.perfiles.length > 0 ? ` · Perfiles: ${norma.perfiles.join(", ")}` : null}
      </p>
      {children}
    </article>
  );
}
