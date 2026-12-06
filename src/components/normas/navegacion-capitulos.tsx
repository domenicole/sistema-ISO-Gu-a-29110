import Link from "next/link";
import { Icono } from "@/components/ui/icono";
import type { Norma } from "@/domain/contenido";

function Capitulo({ norma, sentido }: { norma: Norma; sentido: "anterior" | "siguiente" }) {
  const siguiente = sentido === "siguiente";
  return (
    <Link
      href={`/normas/${norma.slug}`}
      rel={siguiente ? "next" : "prev"}
      className={`flex flex-1 items-center gap-3 rounded-lg border border-border bg-surface p-4 shadow-card transition-colors duration-120 ease-state-change hover:border-corporate ${
        siguiente ? "flex-row-reverse text-right" : ""
      }`}
    >
      <Icono nombre={siguiente ? "arrow-right" : "arrow-left"} className="size-5 text-corporate" />
      <span className="flex flex-col">
        <span className="text-label-md text-secondary-text">{siguiente ? "Siguiente" : "Anterior"}</span>
        <span className="font-mono text-mono-sm text-corporate">{norma.codigo}</span>
        <span className="text-title-md text-on-surface">{norma.titulo}</span>
      </span>
    </Link>
  );
}

/** Capítulo anterior y siguiente dentro de la familia (navegación por capítulos, M1). */
export function NavegacionCapitulos({ anterior, siguiente }: { anterior: Norma | null; siguiente: Norma | null }) {
  if (!anterior && !siguiente) return null;
  return (
    <nav aria-label="Capítulos" className="flex flex-col gap-3 sm:flex-row">
      {anterior ? <Capitulo norma={anterior} sentido="anterior" /> : <span className="hidden flex-1 sm:block" />}
      {siguiente ? <Capitulo norma={siguiente} sentido="siguiente" /> : <span className="hidden flex-1 sm:block" />}
    </nav>
  );
}
