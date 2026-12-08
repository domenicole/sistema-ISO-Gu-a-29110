import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EncabezadoPagina, SinResultados } from "@/components/ui/estados";
import { formatearFecha } from "@/components/ui/formato";
import { Icono } from "@/components/ui/icono";
import { Table, Td, Th } from "@/components/ui/table";
import { BrechasPendientes } from "@/components/tablero/brechas-pendientes";
import { barra, EstadoBadge, formatearPorcentaje } from "@/components/tablero/estado";
import { EvolucionNormas } from "@/components/tablero/evolucion-normas";
import { GraficoCumplimiento } from "@/components/tablero/grafico-cumplimiento";
import { leerFiltro, sinAccion } from "@/domain/brechas";
import { AVISO_SIN_APLICABLES, sinItemsAplicables } from "@/domain/cumplimiento";
import { tableroDeOrganizacion } from "@/services/tablero";

export async function generateMetadata({ params }: PageProps<"/tablero/[organizacionId]">): Promise<Metadata> {
  const tablero = await tableroDeOrganizacion((await params).organizacionId);
  return { title: `Tablero · ${tablero?.organizacion.nombre ?? "Organización no encontrada"} · ISO-Guía 29110` };
}

/**
 * Tablero de una organización (M5, RF-09, RF-11, RF-12): indicadores globales, estado de
 * cada norma, avance por proceso y brechas. Las normas sin evaluación aparecen como
 * «No iniciado». Todos los roles.
 */
export default async function PaginaTableroOrganizacion({
  params,
  searchParams,
}: PageProps<"/tablero/[organizacionId]">) {
  const [{ organizacionId }, parametros] = await Promise.all([params, searchParams]);
  const tablero = await tableroDeOrganizacion(organizacionId);
  if (!tablero) notFound();
  const { organizacion, resultado, normasEvaluadas, totalNormas, normas } = tablero;
  const evaluadas = normas.filter((estado) => estado.evaluacion);
  const brechas = evaluadas.flatMap((estado) => estado.brechas);

  const indicadores = [
    { etiqueta: "Cumplimiento global", valor: formatearPorcentaje(resultado.porcentaje) },
    { etiqueta: "Normas evaluadas", valor: `${normasEvaluadas} de ${totalNormas}` },
    { etiqueta: "Ítems sin responder", valor: String(resultado.sinResponder) },
    { etiqueta: "Brechas sin acción de mejora", valor: `${brechas.filter(sinAccion).length} de ${brechas.length}` },
  ];

  return (
    <>
      <Link
        href="/tablero"
        className="inline-flex items-center gap-1.5 text-label-md text-corporate hover:text-corporate-hover"
      >
        <Icono nombre="arrow-left" className="size-4" />
        Tablero de estado
      </Link>

      <EncabezadoPagina
        titulo={organizacion.nombre}
        descripcion="Suma de C, P, T y NA de la última evaluación de cada norma evaluada."
        acciones={<EstadoBadge estado={resultado.estado} />}
      />

      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {indicadores.map(({ etiqueta, valor }) => (
          <div
            key={etiqueta}
            className="flex flex-col gap-1 rounded-lg border border-border bg-surface p-4 shadow-card"
          >
            <dt className="text-label-md text-secondary-text">{etiqueta}</dt>
            <dd className="font-headline text-headline-lg text-on-surface tabular-nums">{valor}</dd>
          </div>
        ))}
      </dl>

      <Card
        titulo="Estado por norma"
        descripcion="C cumple · P parcial · NC no cumple · NA no aplica · S/R sin responder."
      >
        <GraficoCumplimiento
          titulo="Cumplimiento por norma"
          barras={normas.map(({ norma, resultado: r }) => barra(norma.codigo, r))}
        />
        <Table titulo="Estado por norma" ocultarTitulo>
          <thead>
            <tr>
              <Th>Norma</Th>
              <Th>Última evaluación</Th>
              <Th className="text-right">C</Th>
              <Th className="text-right">P</Th>
              <Th className="text-right">NC</Th>
              <Th className="text-right">NA</Th>
              <Th className="text-right">S/R</Th>
              <Th className="text-right">Cumplimiento</Th>
              <Th>Estado</Th>
              <Th>Reporte</Th>
            </tr>
          </thead>
          <tbody>
            {normas.map(({ norma, evaluacion, resultado: r, cumpleSinEvidencia }) => (
              <tr key={norma.slug}>
                <th scope="row" className="border-b border-border px-4 py-3 text-left align-top text-title-md">
                  <Link href={`/normas/${norma.slug}`} className="text-corporate hover:text-corporate-hover">
                    {norma.codigo}
                  </Link>
                  <span className="block text-body-sm text-secondary-text">{norma.titulo}</span>
                </th>
                <Td>
                  {evaluacion ? (
                    <Link href={`/evaluaciones/${evaluacion.id}`} className="text-corporate hover:text-corporate-hover">
                      {formatearFecha(evaluacion.fecha)}
                      {evaluacion.cerrada ? " (cerrada)" : ""}
                    </Link>
                  ) : (
                    "Sin evaluar"
                  )}
                </Td>
                <Td className="text-right tabular-nums">{r.c}</Td>
                <Td className="text-right tabular-nums">{r.p}</Td>
                <Td className="text-right tabular-nums">{r.nc}</Td>
                <Td className="text-right tabular-nums">{r.na}</Td>
                <Td className="text-right tabular-nums">{r.sinResponder}</Td>
                <Td className="text-right tabular-nums">{formatearPorcentaje(r.porcentaje)}</Td>
                <Td>
                  <div className="flex flex-col items-start gap-1">
                    <EstadoBadge estado={r.estado} />
                    {evaluacion && sinItemsAplicables(r) ? <Badge tono="neutral">{AVISO_SIN_APLICABLES}</Badge> : null}
                    {cumpleSinEvidencia > 0 ? (
                      <Badge tono="advertencia">{cumpleSinEvidencia} «Cumple» sin evidencia</Badge>
                    ) : null}
                  </div>
                </Td>
                <Td>
                  {evaluacion ? (
                    <span className="flex gap-3">
                      <a
                        href={`/reportes/${evaluacion.id}/pdf`}
                        className="text-corporate underline hover:text-corporate-hover"
                        aria-label={`Descargar el reporte PDF de ${norma.codigo}`}
                      >
                        PDF
                      </a>
                      <a
                        href={`/reportes/${evaluacion.id}/xlsx`}
                        className="text-corporate underline hover:text-corporate-hover"
                        aria-label={`Descargar el reporte en hoja de cálculo de ${norma.codigo}`}
                      >
                        XLSX
                      </a>
                    </span>
                  ) : (
                    "—"
                  )}
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Card>

      <Card
        titulo="Avance por proceso"
        descripcion="La misma fórmula sobre los ítems de cada proceso, en las normas ya evaluadas."
      >
        {evaluadas.length === 0 ? (
          <SinResultados titulo="Esta organización aún no tiene evaluaciones.">
            Se crean con «Evaluar» desde la ficha de una norma.
          </SinResultados>
        ) : (
          <div className="flex flex-col gap-6">
            {evaluadas.map(({ norma, procesos }) => (
              <div key={norma.slug} className="flex flex-col gap-3">
                <GraficoCumplimiento
                  titulo={`Avance por proceso de ${norma.codigo}`}
                  barras={procesos.map(({ proceso, resultado: r }) => barra(proceso, r))}
                />
                <Table titulo={`${norma.codigo} · ${norma.titulo}`}>
                  <thead>
                    <tr>
                      <Th>Proceso</Th>
                      <Th className="text-right">Ítems</Th>
                      <Th className="text-right">Cumplimiento</Th>
                      <Th>Estado</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {procesos.map(({ proceso, resultado: r }) => (
                      <tr key={proceso}>
                        <th scope="row" className="border-b border-border px-4 py-3 text-left align-top text-title-md">
                          {proceso}
                        </th>
                        <Td className="text-right tabular-nums">{r.c + r.p + r.nc + r.na + r.sinResponder}</Td>
                        <Td className="text-right tabular-nums">{formatearPorcentaje(r.porcentaje)}</Td>
                        <Td>
                          <EstadoBadge estado={r.estado} />
                        </Td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card
        titulo="Evolución entre evaluaciones"
        descripcion="Cada evaluación se calcula con sus respuestas; «pp» son puntos porcentuales respecto a la anterior."
      >
        <EvolucionNormas normas={normas} />
      </Card>

      <section id="brechas" className="scroll-mt-6">
        <Card
          titulo="Brechas pendientes"
          descripcion="Ítems «No cumple» y «Cumple parcialmente» de la última evaluación de cada norma."
        >
          <BrechasPendientes brechas={brechas} filtro={leerFiltro(parametros)} ruta={`/tablero/${organizacion.id}`} />
        </Card>
      </section>
    </>
  );
}
