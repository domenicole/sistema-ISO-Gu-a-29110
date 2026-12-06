import Link from "next/link";
import { ancla } from "@/domain/biblioteca";
import type { Familia, Norma } from "@/domain/contenido";
import { construirMapa, MEDIDAS, type GrupoMapa } from "@/domain/mapa";

const { anchoNodo, altoNodo, borde, margen } = MEDIDAS;
const RELLENO = 12;

/**
 * Mapa gráfico de una familia (M1, RF-03): una banda por tipo, un recuadro por norma
 * que abre su ficha y líneas entre normas vinculadas. Es SVG hecho en el servidor:
 * los recuadros son enlaces, así que se recorren con Tab y se abren con Enter.
 * Debajo va la misma información como lista (alternativa textual).
 */
export function MapaFamilia({
  familia,
  normas,
  todas,
}: {
  familia: Familia;
  normas: Norma[];
  /** Todas las normas por slug, para nombrar vínculos con otras familias. */
  todas: Map<string, Norma>;
}) {
  const id = ancla(familia.codigo, "mapa");
  const idTexto = `${id}-texto`;
  const mapa = construirMapa(normas);

  return (
    <section aria-labelledby={id} className="flex flex-col gap-4">
      <header className="flex flex-col gap-1">
        <p className="font-mono text-mono-sm text-corporate">{familia.codigo}</p>
        <h2 id={id} className="font-headline text-headline-md text-on-surface">
          {familia.nombre}
        </h2>
      </header>

      {mapa.grupos.length === 0 ? (
        <p className="text-body-md text-secondary-text">Esta familia todavía no tiene normas registradas.</p>
      ) : (
        <>
          <p className="text-body-md text-on-surface-subtle">
            Cada recuadro abre la ficha de su norma; las líneas unen normas vinculadas.{" "}
            <a href={`#${idTexto}`} className="text-corporate underline hover:text-corporate-hover">
              Ver el mapa como lista
            </a>
          </p>
          <div className="overflow-x-auto rounded-lg border border-border bg-surface p-2 shadow-card">
            <svg
              viewBox={`0 0 ${mapa.ancho} ${mapa.alto}`}
              width={mapa.ancho}
              height={mapa.alto}
              role="group"
              aria-label={`Mapa de ${familia.codigo}`}
              className="mx-auto block max-w-none"
            >
              <g aria-hidden="true">
                {mapa.grupos.map((grupo) => (
                  <g key={grupo.tipo}>
                    <rect
                      x={borde}
                      y={grupo.y}
                      width={mapa.ancho - 2 * borde}
                      height={grupo.alto}
                      rx={8}
                      className="fill-surface-subtle"
                    />
                    <text x={margen} y={grupo.y + 26} className="fill-on-surface text-title-md">
                      Capítulo {grupo.numero} · {grupo.tipo}
                    </text>
                  </g>
                ))}
              </g>
              <g aria-hidden="true">
                {mapa.relaciones.map((relacion) => (
                  <path
                    key={`${relacion.origen}-${relacion.destino}`}
                    d={relacion.trazo}
                    strokeWidth={1.5}
                    className="fill-none stroke-corporate/70"
                  />
                ))}
              </g>
              {mapa.grupos.map((grupo) => (
                <Capitulo key={grupo.tipo} grupo={grupo} />
              ))}
            </svg>
          </div>
          <MapaEnTexto id={idTexto} grupos={mapa.grupos} todas={todas} />
        </>
      )}
    </section>
  );
}

/** Recuadros de un tipo; el grupo lleva el nombre del capítulo para lectores de pantalla. */
function Capitulo({ grupo }: { grupo: GrupoMapa }) {
  return (
    <g role="group" aria-label={`Capítulo ${grupo.numero} · ${grupo.tipo}`}>
      {grupo.nodos.map(({ norma, x, y, codigo, lineas }) => (
        <Link
          key={norma.slug}
          href={`/normas/${norma.slug}`}
          aria-label={`${norma.codigo} · ${norma.titulo}`}
          className="group outline-none"
        >
          <rect
            x={x}
            y={y}
            width={anchoNodo}
            height={altoNodo}
            rx={8}
            className="fill-surface stroke-border-strong transition-colors duration-120 ease-state-change group-hover:stroke-corporate group-focus-visible:stroke-corporate group-focus-visible:[stroke-width:3]"
          />
          <text x={x + RELLENO} y={y + 22} className="fill-corporate font-mono text-mono-sm">
            {codigo}
          </text>
          <text className="fill-on-surface text-body-sm font-medium">
            {lineas.map((linea, i) => (
              <tspan key={i} x={x + RELLENO} y={y + 44 + i * 18}>
                {linea}
              </tspan>
            ))}
          </text>
        </Link>
      ))}
    </g>
  );
}

/** Alternativa textual: los mismos capítulos, normas y vínculos, como listas. */
function MapaEnTexto({ id, grupos, todas }: { id: string; grupos: GrupoMapa[]; todas: Map<string, Norma> }) {
  return (
    <section
      aria-labelledby={id}
      className="flex scroll-mt-20 flex-col gap-4 rounded-lg border border-border bg-surface p-5 shadow-card"
    >
      <h3 id={id} className="font-headline text-title-lg text-on-surface">
        Mapa como lista
      </h3>
      {grupos.map((grupo) => (
        <div key={grupo.tipo} className="flex flex-col gap-2">
          <h4 className="text-title-md text-on-surface">
            Capítulo {grupo.numero} · {grupo.tipo}
          </h4>
          <ul className="flex flex-col gap-2 pl-1">
            {grupo.nodos.map(({ norma, relacionadas }) => (
              <li key={norma.slug} className="flex flex-col">
                <Link href={`/normas/${norma.slug}`} className="text-body-md text-corporate hover:text-corporate-hover">
                  {norma.codigo} · {norma.titulo}
                </Link>
                <p className="text-body-sm text-on-surface-subtle">
                  {relacionadas.length === 0 ? (
                    "Sin normas vinculadas."
                  ) : (
                    <>
                      Vinculada con:{" "}
                      {relacionadas.map((slug, i) => {
                        const otra = todas.get(slug);
                        return (
                          <span key={slug}>
                            {i > 0 ? ", " : null}
                            {otra ? (
                              <Link href={`/normas/${slug}`} className="underline hover:text-corporate">
                                {otra.codigo}
                              </Link>
                            ) : (
                              `${slug} (sin ficha todavía)`
                            )}
                          </span>
                        );
                      })}
                    </>
                  )}
                </p>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
