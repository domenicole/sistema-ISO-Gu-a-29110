import { Badge, type TonoBadge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { formatearFecha } from "@/components/ui/formato";
import type { Apartado } from "@/domain/contenido";
import { agruparPorProceso, cumpleSinEvidencia, ETIQUETA_VALOR, type ValorRespuesta } from "@/domain/evaluaciones";
import type { Respuesta } from "@/services/evaluaciones";
import { DetalleRespuesta } from "./detalle-respuesta";
import { EvidenciasRespuesta } from "./evidencias-respuesta";
import { OpcionesRespuesta } from "./opciones-respuesta";

const TONO_VALOR: Record<ValorRespuesta, TonoBadge> = { C: "exito", P: "advertencia", NC: "peligro", NA: "neutral" };

/** Lo registrado en una respuesta, de solo lectura. */
function ResumenDetalle({ respuesta }: { respuesta: Respuesta }) {
  const datos = [
    ["Responsable", respuesta.responsable],
    ["Fecha", respuesta.fecha ? formatearFecha(respuesta.fecha) : ""],
    ["Observación", respuesta.observacion],
    ["Acción de mejora", respuesta.accionMejora],
  ];
  return (
    <dl className="grid gap-3 sm:grid-cols-2">
      {datos.map(([termino, valor]) => (
        <div key={termino} className="flex flex-col gap-1">
          <dt className="text-label-md text-secondary-text">{termino}</dt>
          <dd className="text-body-md whitespace-pre-line text-on-surface">{valor || "—"}</dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * Lista de verificación de una norma (RF-06): proceso → actividad (apartado) → tarea (ítem).
 * Los encabezados forman la jerarquía h2 › h3 para recorrerla con lector de pantalla.
 * Si es `editable`, cada ítem muestra sus cuatro opciones y, ya respondido, su detalle;
 * si no, solo la respuesta y lo registrado.
 */
export function ListaVerificacion({
  evaluacionId,
  apartados,
  respuestas,
  editable,
}: {
  evaluacionId: string;
  apartados: Apartado[];
  respuestas: Record<string, Respuesta>;
  editable: boolean;
}) {
  return (
    <div className="flex flex-col gap-10">
      {agruparPorProceso(apartados).map((grupo) => (
        <section key={grupo.proceso} className="flex flex-col gap-4">
          <h2 className="font-headline text-headline-md text-on-surface">{grupo.proceso}</h2>
          {grupo.apartados.map((apartado) => (
            <Card
              key={apartado.id}
              nivel={3}
              titulo={`${apartado.codigo} · ${apartado.nombre}`}
              descripcion={`${apartado.items.length} tareas`}
            >
              <ol className="flex flex-col divide-y divide-border">
                {apartado.items.map((item) => {
                  const respuesta = respuestas[item.id];
                  const valor = respuesta?.valor;
                  return (
                    <li key={item.id} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0">
                      <div className="flex flex-col gap-1">
                        <p className="text-body-md text-on-surface">
                          <span className="mr-2 font-mono text-mono-sm text-corporate">{item.codigo}</span>
                          {item.enunciado}
                        </p>
                        <p className="text-body-sm text-secondary-text">
                          {item.productoEsperado ? `Evidencia esperada: ${item.productoEsperado}` : null}
                          {item.productoEsperado && item.rolResponsable ? " · " : null}
                          {item.rolResponsable ? `Rol: ${item.rolResponsable}` : null}
                        </p>
                      </div>
                      {editable ? (
                        <OpcionesRespuesta
                          evaluacionId={evaluacionId}
                          itemId={item.id}
                          codigo={item.codigo}
                          valor={valor}
                        />
                      ) : (
                        <p>
                          {valor ? (
                            <Badge tono={TONO_VALOR[valor]}>{ETIQUETA_VALOR[valor]}</Badge>
                          ) : (
                            <Badge>Sin responder</Badge>
                          )}
                        </p>
                      )}
                      {respuesta && cumpleSinEvidencia(respuesta) ? (
                        <p>
                          <Badge tono="advertencia">«Cumple» sin evidencia</Badge>
                        </p>
                      ) : null}
                      {respuesta ? (
                        <details className="rounded border border-border p-3">
                          <summary className="cursor-pointer text-label-lg text-corporate">
                            Detalle y evidencias de {item.codigo} ({respuesta.evidencias.length})
                          </summary>
                          <div className="mt-4 flex flex-col gap-6">
                            {editable ? (
                              <DetalleRespuesta respuesta={respuesta} />
                            ) : (
                              <ResumenDetalle respuesta={respuesta} />
                            )}
                            <EvidenciasRespuesta respuesta={respuesta} editable={editable} />
                          </div>
                        </details>
                      ) : null}
                    </li>
                  );
                })}
              </ol>
            </Card>
          ))}
        </section>
      ))}
    </div>
  );
}
