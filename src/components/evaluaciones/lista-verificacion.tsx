import { Card } from "@/components/ui/card";
import type { Apartado } from "@/domain/contenido";
import { agruparPorProceso } from "@/domain/evaluaciones";

/**
 * Lista de verificación de una norma (RF-06): proceso → actividad (apartado) → tarea (ítem).
 * Los encabezados forman la jerarquía h2 › h3 para recorrerla con lector de pantalla.
 */
export function ListaVerificacion({ apartados }: { apartados: Apartado[] }) {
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
                {apartado.items.map((item) => (
                  <li key={item.id} className="flex flex-col gap-2 py-4 first:pt-0 last:pb-0">
                    <p className="text-body-md text-on-surface">
                      <span className="mr-2 font-mono text-mono-sm text-corporate">{item.codigo}</span>
                      {item.enunciado}
                    </p>
                    <p className="text-body-sm text-secondary-text">
                      {item.productoEsperado ? `Evidencia esperada: ${item.productoEsperado}` : null}
                      {item.productoEsperado && item.rolResponsable ? " · " : null}
                      {item.rolResponsable ? `Rol: ${item.rolResponsable}` : null}
                    </p>
                  </li>
                ))}
              </ol>
            </Card>
          ))}
        </section>
      ))}
    </div>
  );
}
