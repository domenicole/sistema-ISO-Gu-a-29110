import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { AccesoNorma } from "@/components/normas/acceso-norma";
import { BotonEvaluar } from "@/components/normas/boton-evaluar";
import { NavegacionCapitulos } from "@/components/normas/navegacion-capitulos";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EnlaceExterno } from "@/components/ui/enlace-externo";
import { Icono } from "@/components/ui/icono";
import { Table, Td, Th } from "@/components/ui/table";
import { capitulosVecinos } from "@/domain/biblioteca";
import { requireRol } from "@/services/auth";
import { listarNormas, obtenerNorma } from "@/services/contenido";

export async function generateMetadata({ params }: PageProps<"/normas/[slug]">): Promise<Metadata> {
  const norma = await obtenerNorma((await params).slug);
  return { title: norma ? `${norma.codigo} · ISO-Guía 29110` : "Norma no encontrada · ISO-Guía 29110" };
}

const NO_REGISTRADO = <p className="text-body-md text-secondary-text">No registrado.</p>;

/** Texto con párrafos separados por una línea en blanco. */
function Parrafos({ texto }: { texto: string }) {
  const parrafos = texto.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  if (parrafos.length === 0) return NO_REGISTRADO;
  return (
    <div className="flex max-w-3xl flex-col gap-3 text-body-lg text-on-surface">
      {parrafos.map((parrafo, i) => (
        <p key={i}>{parrafo}</p>
      ))}
    </div>
  );
}

function Dato({ termino, children }: { termino: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-label-md text-secondary-text">{termino}</dt>
      <dd className="text-body-md text-on-surface">{children}</dd>
    </div>
  );
}

/**
 * Ficha de una norma (M2, RF-02) con su acceso oficial (M3, RF-04),
 * el botón «Evaluar» (SAR-03) y la navegación por capítulos.
 */
export default async function PaginaNorma({ params }: PageProps<"/normas/[slug]">) {
  const usuario = await requireRol();
  const { slug } = await params;
  const [norma, normas] = await Promise.all([obtenerNorma(slug), listarNormas()]);
  if (!norma) notFound();

  const porSlug = new Map(normas.map((n) => [n.slug, n]));
  const { anterior, siguiente } = capitulosVecinos(normas, slug);
  const puedeEvaluar = usuario.rol === "administrador" || usuario.rol === "evaluador";
  const totalItems = norma.apartados.reduce((suma, apartado) => suma + apartado.items.length, 0);

  return (
    <>
      <nav aria-label="Ruta de navegación">
        <ol className="flex flex-wrap items-center gap-1.5 text-label-md text-on-surface-subtle">
          <li>
            <Link href="/biblioteca" className="hover:text-corporate">
              Biblioteca
            </Link>
          </li>
          <li aria-hidden="true">
            <Icono nombre="chevron-right" className="size-3.5" />
          </li>
          <li>{norma.tipo}</li>
          <li aria-hidden="true">
            <Icono nombre="chevron-right" className="size-3.5" />
          </li>
          <li aria-current="page" className="text-on-surface">
            {norma.codigo}
          </li>
        </ol>
      </nav>

      <header className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex flex-col gap-2">
          <p className="font-mono text-mono-sm text-corporate">{norma.codigo}</p>
          <h1 className="font-headline text-headline-lg text-on-surface">{norma.titulo}</h1>
          <p className="flex flex-wrap gap-2">
            <Badge tono="info">Edición {norma.edicion}</Badge>
            <Badge tono="neutral">{norma.tipo}</Badge>
          </p>
        </div>
        <div className="flex flex-col items-start gap-3 sm:flex-row lg:flex-col lg:items-end">
          <AccesoNorma norma={norma} />
          {puedeEvaluar ? <BotonEvaluar slug={norma.slug} /> : null}
        </div>
      </header>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <Card titulo="Propósito">
            <Parrafos texto={norma.proposito} />
          </Card>
          <Card titulo="Introducción">
            <Parrafos texto={norma.introduccion} />
          </Card>
          <Card titulo="Contenido principal">
            {norma.contenidoPrincipal.length > 0 ? (
              <ul className="flex list-disc flex-col gap-1.5 pl-5 text-body-md text-on-surface">
                {norma.contenidoPrincipal.map((elemento) => (
                  <li key={elemento}>{elemento}</li>
                ))}
              </ul>
            ) : (
              NO_REGISTRADO
            )}
          </Card>
          {norma.apartados.length > 0 ? (
            <Table titulo={`Apartados de la lista de verificación (${totalItems} ítems)`}>
              <thead>
                <tr>
                  <Th>Código</Th>
                  <Th>Apartado</Th>
                  <Th>Proceso</Th>
                  <Th className="text-right">Ítems</Th>
                </tr>
              </thead>
              <tbody>
                {norma.apartados.map((apartado) => (
                  <tr key={apartado.id}>
                    <Td className="font-mono text-mono-sm text-corporate">{apartado.codigo}</Td>
                    <Td>{apartado.nombre}</Td>
                    <Td className="text-on-surface-subtle">{apartado.proceso || "—"}</Td>
                    <Td className="text-right tabular-nums">{apartado.items.length}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          ) : null}
        </div>

        <div className="flex flex-col gap-6">
          <Card titulo="Ficha técnica">
            <dl className="flex flex-col gap-4">
              <Dato termino="Código">
                <span className="font-mono text-mono-sm">{norma.codigo}</span>
              </Dato>
              <Dato termino="Edición">{norma.edicion}</Dato>
              <Dato termino="Audiencia">{norma.audiencia || "No registrada."}</Dato>
              <Dato termino="Perfiles">{norma.perfiles.length > 0 ? norma.perfiles.join(", ") : "No aplica."}</Dato>
              <Dato termino="Normas vinculadas">
                {norma.normasVinculadas.length > 0 ? (
                  <ul className="flex flex-col gap-1">
                    {norma.normasVinculadas.map((vinculada) => {
                      const destino = porSlug.get(vinculada);
                      return (
                        <li key={vinculada}>
                          {destino ? (
                            <Link href={`/normas/${destino.slug}`} className="text-corporate hover:text-corporate-hover">
                              {destino.codigo} · {destino.titulo}
                            </Link>
                          ) : (
                            <span>
                              {vinculada} <span className="text-secondary-text">(sin ficha todavía)</span>
                            </span>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  "Ninguna."
                )}
              </Dato>
            </dl>
          </Card>
          <Card titulo="Fuentes consultadas">
            {norma.fuentes.length > 0 ? (
              <ol className="flex list-decimal flex-col gap-2 pl-5 text-body-sm text-on-surface">
                {norma.fuentes.map((fuente) => (
                  <li key={fuente.cita} className="break-words">
                    {fuente.cita}
                    {fuente.url ? (
                      <>
                        {" "}
                        <EnlaceExterno href={fuente.url} className="text-corporate underline hover:text-corporate-hover">
                          {fuente.url}
                        </EnlaceExterno>
                      </>
                    ) : null}
                  </li>
                ))}
              </ol>
            ) : (
              NO_REGISTRADO
            )}
          </Card>
        </div>
      </div>

      <NavegacionCapitulos anterior={anterior} siguiente={siguiente} />
    </>
  );
}
