import { Badge, type TonoBadge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import type { Apartado } from "@/domain/contenido";
import { agruparPorProceso, ETIQUETA_VALOR, type ValorRespuesta } from "@/domain/evaluaciones";
import { OpcionesRespuesta } from "./opciones-respuesta";

const TONO_VALOR: Record<ValorRespuesta, TonoBadge> = { C: "exito", P: "advertencia", NC: "peligro", NA: "neutral" };

/**
 * Lista de verificación de una norma (RF-06): proceso → actividad (apartado) → tarea (ítem).
 * Los encabezados forman la jerarquía h2 › h3 para recorrerla con lector de pantalla.
 * Si es `editable`, cada ítem muestra sus cuatro opciones; si no, solo la respuesta.
 */
export function ListaVerificacion({
  evaluacionId,
  apartados,
  respuestas,
  editable,
}: {
  evaluacionId: string;
  apartados: Apartado[];
  respuestas: Record<string, ValorRespuesta>;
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
                  const valor = respuestas[item.id];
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
