import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { EncabezadoPagina, SinResultados } from "@/components/ui/estados";
import { Table, Td, Th } from "@/components/ui/table";
import { barra, EstadoBadge, formatearPorcentaje } from "@/components/tablero/estado";
import { GraficoCumplimiento } from "@/components/tablero/grafico-cumplimiento";
import { resumenOrganizaciones } from "@/services/tablero";

export const metadata: Metadata = { title: "Tablero de estado · ISO-Guía 29110" };

/** Portada del tablero (M5): cumplimiento global de cada organización. Todos los roles. */
export default async function PaginaTablero() {
  const resumen = await resumenOrganizaciones();

  return (
    <>
      <EncabezadoPagina
        titulo="Tablero de estado"
        descripcion="Cumplimiento = (C + 0,5 × P) / (T − NA) × 100, con la última evaluación de cada norma."
      />

      <Card titulo="Organizaciones" descripcion="Elige una organización para ver el detalle por norma y por proceso.">
        {resumen.length === 0 ? (
          <SinResultados titulo="Aún no hay organizaciones registradas.">
            Regístralas en{" "}
            <Link href="/organizaciones" className="text-corporate underline">
              Organizaciones
            </Link>
            .
          </SinResultados>
        ) : (
          <>
            <GraficoCumplimiento
              titulo="Cumplimiento por organización"
              barras={resumen.map(({ organizacion, resultado }) => barra(organizacion.nombre, resultado))}
            />
            <Table titulo="Cumplimiento por organización" ocultarTitulo>
              <thead>
                <tr>
                  <Th>Organización</Th>
                  <Th className="text-right">Normas evaluadas</Th>
                  <Th className="text-right">Cumplimiento</Th>
                  <Th>Estado</Th>
                </tr>
              </thead>
              <tbody>
                {resumen.map(({ organizacion, resultado, normasEvaluadas, totalNormas }) => (
                  <tr key={organizacion.id}>
                    <th scope="row" className="border-b border-border px-4 py-3 text-left align-top text-title-md">
                      <Link href={`/tablero/${organizacion.id}`} className="text-corporate hover:text-corporate-hover">
                        {organizacion.nombre}
                      </Link>
                    </th>
                    <Td className="text-right tabular-nums">
                      {normasEvaluadas} de {totalNormas}
                    </Td>
                    <Td className="text-right tabular-nums">{formatearPorcentaje(resultado.porcentaje)}</Td>
                    <Td>
                      <EstadoBadge estado={resultado.estado} />
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </>
        )}
      </Card>
    </>
  );
}
