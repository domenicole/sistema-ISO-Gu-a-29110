import Link from "next/link";
import { ancla } from "@/domain/biblioteca";
import type { Familia, Norma } from "@/domain/contenido";
import { construirMapa, MEDIDAS, partirLineas, type GrupoMapa, type Mapa } from "@/domain/mapa";

const { anchoNodo, altoNodo, borde, anchoEtiqueta } = MEDIDAS;
const RELLENO = 14;

/**
 * Mapa gráfico de una familia (M1, RF-03): una franja por tipo, un recuadro por norma
 * que abre su ficha y líneas entre normas vinculadas. Es SVG hecho en el servidor:
 * los recuadros son enlaces, así que se recorren con Tab y se abren con Enter.
 * Al pasar el cursor o el foco por una norma se resaltan sus vínculos (solo CSS).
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
  const idSvg = `m-${id}`;
  const mapa = construirMapa(normas);
  // Claves cortas y seguras para CSS: n0, n1… en el orden de los recuadros.
  const clave = new Map(mapa.grupos.flatMap((grupo) => grupo.nodos).map((nodo, i) => [nodo.norma.slug, `n${i}`]));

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
            Cada recuadro abre la ficha de su norma; las líneas unen normas vinculadas. Pasa el cursor o el foco
            por una norma para resaltar sus vínculos.{" "}
            <a href={`#${idTexto}`} className="text-corporate underline hover:text-corporate-hover">
              Ver el mapa como lista
            </a>
          </p>
          <div className="overflow-x-auto rounded-lg border border-border bg-surface p-2 shadow-card">
            <svg
              id={idSvg}
              viewBox={`0 0 ${mapa.ancho} ${mapa.alto}`}
              role="group"
              aria-label={`Mapa de ${familia.codigo}`}
              // Se ajusta al ancho disponible sin pasar de su tamaño natural; por debajo del
              // 80 % el texto sería ilegible, así que ahí aparece el desplazamiento horizontal.
              style={{ maxWidth: mapa.ancho, minWidth: Math.round(mapa.ancho * 0.8) }}
              className="mx-auto block h-auto w-full"
            >
              <style>{estilosResaltado(idSvg, mapa, clave)}</style>
              <g aria-hidden="true">
                {mapa.grupos.map((grupo) => (
                  <Franja key={grupo.tipo} grupo={grupo} ancho={mapa.ancho} />
                ))}
              </g>
              <g aria-hidden="true" className="text-corporate">
                {mapa.relaciones.map((relacion) => {
                  const [inicio, fin] = [relacion.puntos[0], relacion.puntos.at(-1)!];
                  const a = clave.get(relacion.origen);
                  const b = clave.get(relacion.destino);
                  return (
                    <g key={`${relacion.origen}-${relacion.destino}`} data-a={a} data-b={b} className="mapa-linea">
                      <path d={relacion.trazo} strokeWidth={1.5} className="fill-none stroke-current" />
                      <circle cx={inicio[0]} cy={inicio[1]} r={2.5} className="fill-current" />
                      <circle cx={fin[0]} cy={fin[1]} r={2.5} className="fill-current" />
                    </g>
                  );
                })}
              </g>
              {mapa.grupos.map((grupo) => (
                <Capitulo key={grupo.tipo} grupo={grupo} clave={clave} />
              ))}
            </svg>
          </div>
          <MapaEnTexto id={idTexto} grupos={mapa.grupos} todas={todas} />
        </>
      )}
    </section>
  );
}

/**
 * Reglas de resaltado: con una norma bajo el cursor o con foco, sus líneas y las normas
 * vinculadas quedan marcadas y el resto de líneas se atenúa.
 */
function estilosResaltado(idSvg: string, mapa: Mapa, clave: Map<string, string>): string {
  const raiz = `#${idSvg}`;
  const reglas = [
    `${raiz} .mapa-linea{opacity:.35;transition:opacity 120ms ease}`,
    `${raiz}:has(a:hover,a:focus-visible) .mapa-linea{opacity:.1}`,
  ];
  for (const nodo of mapa.grupos.flatMap((grupo) => grupo.nodos)) {
    const n = clave.get(nodo.norma.slug)!;
    const activo = `${raiz}:has([data-n=${n}]:hover,[data-n=${n}]:focus-visible)`;
    reglas.push(`${activo} [data-a=${n}],${activo} [data-b=${n}]{opacity:1;stroke-width:2.5px}`);
    const vecinos = nodo.relacionadas.flatMap((slug) => clave.get(slug) ?? []);
    if (vecinos.length > 0) {
      reglas.push(`${vecinos.map((v) => `${activo} [data-n=${v}] rect`).join(",")}{stroke:var(--color-corporate)}`);
    }
  }
  return reglas.join("\n");
}

/** Fondo de un capítulo con su número y nombre en la columna de la izquierda. */
function Franja({ grupo, ancho }: { grupo: GrupoMapa; ancho: number }) {
  const lineas = partirLineas(grupo.tipo, 18, 3);
  const x = borde + 20;
  const cantidad = grupo.nodos.length;
  return (
    <g>
      <rect
        x={borde}
        y={grupo.y}
        width={ancho - 2 * borde}
        height={grupo.alto}
        rx={12}
        className="fill-surface-subtle stroke-border"
      />
      <line
        x1={borde + anchoEtiqueta}
        x2={borde + anchoEtiqueta}
        y1={grupo.y + 16}
        y2={grupo.y + grupo.alto - 16}
        className="stroke-border"
      />
      <text x={x} y={grupo.y + 34} className="fill-corporate font-mono text-mono-sm font-semibold tracking-widest">
        CAPÍTULO {String(grupo.numero).padStart(2, "0")}
      </text>
      <text className="fill-on-surface text-title-md">
        {lineas.map((linea, i) => (
          <tspan key={i} x={x} y={grupo.y + 58 + i * 20}>
            {linea}
          </tspan>
        ))}
      </text>
      <text x={x} y={grupo.y + 58 + lineas.length * 20 + 6} className="fill-on-surface-subtle text-body-sm">
        {cantidad} {cantidad === 1 ? "norma" : "normas"}
      </text>
    </g>
  );
}

/** Recuadros de un tipo; el grupo lleva el nombre del capítulo para lectores de pantalla. */
function Capitulo({ grupo, clave }: { grupo: GrupoMapa; clave: Map<string, string> }) {
  return (
    <g role="group" aria-label={`Capítulo ${grupo.numero} · ${grupo.tipo}`}>
      {grupo.nodos.map(({ norma, x, y, codigo, lineas }) => (
        <Link
          key={norma.slug}
          href={`/normas/${norma.slug}`}
          aria-label={`${norma.codigo} · ${norma.titulo}`}
          data-n={clave.get(norma.slug)}
          className="group outline-none"
        >
          <rect
            x={x}
            y={y}
            width={anchoNodo}
            height={altoNodo}
            rx={10}
            className="fill-surface stroke-border-strong drop-shadow-sm transition-colors duration-120 ease-state-change group-hover:stroke-corporate group-hover:[stroke-width:2] group-focus-visible:stroke-corporate group-focus-visible:[stroke-width:3]"
          />
          <text x={x + RELLENO} y={y + 24} className="fill-corporate font-mono text-mono-sm font-semibold">
            {codigo}
          </text>
          <text className="fill-on-surface text-body-sm">
            {lineas.map((linea, i) => (
              <tspan key={i} x={x + RELLENO} y={y + 46 + i * 18}>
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
