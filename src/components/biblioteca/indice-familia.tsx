import { agruparPorTipo, normalizar } from "@/domain/biblioteca";
import type { Familia, Norma } from "@/domain/contenido";
import { TarjetaNorma } from "./tarjeta-norma";

/** id de ancla legible a partir de un texto: «Visión general» → «vision-general». */
function ancla(...partes: string[]): string {
  return normalizar(partes.join(" ")).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

/**
 * Índice de una familia como libro: tabla de contenido con un capítulo por tipo
 * (enlaces a cada sección) y, debajo, las normas de cada capítulo.
 */
export function IndiceFamilia({ familia, normas }: { familia: Familia; normas: Norma[] }) {
  const idFamilia = ancla(familia.codigo);
  const capitulos = agruparPorTipo(normas).map((grupo, i) => ({
    ...grupo,
    numero: i + 1,
    id: ancla(familia.codigo, grupo.tipo),
  }));

  return (
    <section aria-labelledby={idFamilia} className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <p className="font-mono text-mono-sm text-corporate">{familia.codigo}</p>
        <h2 id={idFamilia} className="font-headline text-headline-md text-on-surface">
          {familia.nombre}
        </h2>
        <p className="max-w-3xl text-body-md text-on-surface-subtle">{familia.descripcion}</p>
      </header>

      {capitulos.length === 0 ? (
        <p className="text-body-md text-secondary-text">Esta familia todavía no tiene normas registradas.</p>
      ) : (
        <>
          <nav
            aria-label={`Capítulos de ${familia.codigo}`}
            className="rounded-lg border border-border bg-surface p-4 shadow-card"
          >
            <p className="mb-2 text-label-sm tracking-wider text-secondary-text uppercase">Índice general</p>
            <ol className="flex flex-col gap-1 sm:flex-row sm:flex-wrap sm:gap-x-6">
              {capitulos.map((capitulo) => (
                <li key={capitulo.id}>
                  <a href={`#${capitulo.id}`} className="text-label-lg text-corporate hover:text-corporate-hover">
                    {capitulo.numero}. {capitulo.tipo}{" "}
                    <span className="text-secondary-text tabular-nums">({capitulo.normas.length})</span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          {capitulos.map((capitulo) => (
            <section key={capitulo.id} aria-labelledby={capitulo.id} className="flex scroll-mt-20 flex-col gap-3">
              <h3 id={capitulo.id} className="font-headline text-title-lg text-on-surface">
                <span className="text-secondary-text">Capítulo {capitulo.numero} · </span>
                {capitulo.tipo}
              </h3>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {capitulo.normas.map((norma) => (
                  <TarjetaNorma key={norma.id} norma={norma} nivel={4} />
                ))}
              </div>
            </section>
          ))}
        </>
      )}
    </section>
  );
}
