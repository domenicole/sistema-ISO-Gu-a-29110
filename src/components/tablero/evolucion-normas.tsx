import Link from "next/link";
import { SinResultados } from "@/components/ui/estados";
import { formatearFecha } from "@/components/ui/formato";
import { Table, Td, Th } from "@/components/ui/table";
import type { EstadoNorma } from "@/services/tablero";
import { barra, EstadoBadge, formatearDiferencia, formatearPorcentaje } from "./estado";
import { GraficoCumplimiento } from "./grafico-cumplimiento";

/**
 * Comparación del historial (RF-14): evolución del cumplimiento de cada norma evaluada,
 * de la evaluación más antigua a la más reciente, con la diferencia respecto a la
 * anterior en puntos porcentuales (pp). El gráfico aparece con dos evaluaciones o más.
 */
export function EvolucionNormas({ normas }: { normas: EstadoNorma[] }) {
  const evaluadas = normas.filter((estado) => estado.evolucion.length > 0);
  if (evaluadas.length === 0) {
    return (
      <SinResultados titulo="Esta organización aún no tiene evaluaciones.">
        Al cerrar una evaluación y crear la siguiente se puede comparar el avance.
      </SinResultados>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      {evaluadas.map(({ norma, evolucion }) => (
        <div key={norma.slug} className="flex flex-col gap-3">
          {evolucion.length > 1 ? (
            <GraficoCumplimiento
              titulo={`Evolución de ${norma.codigo}`}
              barras={evolucion.map((punto, i) =>
                barra(`${formatearFecha(punto.fecha)} · n.º ${i + 1}`, punto.resultado),
              )}
            />
          ) : null}
          <Table titulo={`${norma.codigo} · ${norma.titulo}: ${evolucion.length} evaluaciones`}>
            <thead>
              <tr>
                <Th>Evaluación</Th>
                <Th>Evaluador</Th>
                <Th className="text-right">Cumplimiento</Th>
                <Th>Estado</Th>
                <Th className="text-right">Cambio</Th>
              </tr>
            </thead>
            <tbody>
              {evolucion.map((punto, i) => (
                <tr key={punto.id}>
                  <th scope="row" className="border-b border-border px-4 py-3 text-left align-top text-title-md">
                    <Link href={`/evaluaciones/${punto.id}`} className="text-corporate hover:text-corporate-hover">
                      n.º {i + 1} · {formatearFecha(punto.fecha)}
                    </Link>
                    <span className="block text-body-sm text-secondary-text">
                      {punto.cerrada ? "Cerrada" : "Abierta"}
                    </span>
                  </th>
                  <Td>{punto.evaluador ?? "Sin registrar"}</Td>
                  <Td className="text-right tabular-nums">{formatearPorcentaje(punto.resultado.porcentaje)}</Td>
                  <Td>
                    <EstadoBadge estado={punto.resultado.estado} />
                  </Td>
                  <Td className="text-right tabular-nums">{formatearDiferencia(punto.diferencia)}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
      ))}
    </div>
  );
}
