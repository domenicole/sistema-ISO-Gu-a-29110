import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { SinResultados } from "@/components/ui/estados";
import { formatearFecha } from "@/components/ui/formato";
import { Table, Td, Th } from "@/components/ui/table";
import { EstadoBadge, formatearPorcentaje } from "@/components/tablero/estado";
import type { HistorialNorma } from "@/services/evaluaciones";

/**
 * Historial de evaluaciones de una organización (RF-14): una tabla por norma, de la más
 * reciente a la más antigua, para comparar el avance entre evaluaciones.
 */
export function HistorialEvaluaciones({ historial }: { historial: HistorialNorma[] }) {
  if (historial.length === 0) {
    return (
      <SinResultados titulo="Esta organización aún no tiene evaluaciones.">
        Se crean con «Evaluar» desde la ficha de una norma.
      </SinResultados>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {historial.map(({ norma, evaluaciones }) => (
        <Table key={norma.slug} titulo={`${norma.codigo} · ${norma.titulo}`}>
          <thead>
            <tr>
              <Th>Fecha</Th>
              <Th>Evaluador</Th>
              <Th className="text-right">Cumplimiento</Th>
              <Th>Estado</Th>
              <Th>Situación</Th>
            </tr>
          </thead>
          <tbody>
            {evaluaciones.map((evaluacion) => (
              <tr key={evaluacion.id}>
                <th scope="row" className="border-b border-border px-4 py-3 text-left align-top text-title-md">
                  <Link href={`/evaluaciones/${evaluacion.id}`} className="text-corporate hover:text-corporate-hover">
                    {formatearFecha(evaluacion.fecha)}
                  </Link>
                </th>
                <Td>{evaluacion.evaluador ?? "Sin registrar"}</Td>
                <Td className="text-right tabular-nums">{formatearPorcentaje(evaluacion.porcentaje)}</Td>
                <Td>
                  <EstadoBadge estado={evaluacion.estado} />
                </Td>
                <Td>
                  {evaluacion.cerrada ? <Badge tono="neutral">Cerrada</Badge> : <Badge tono="info">Abierta</Badge>}
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      ))}
    </div>
  );
}
