import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { contarItems, MINIMO_ITEMS, type NormaConApartados } from "@/domain/contenido";
import {
  accionCrearApartado,
  accionCrearItem,
  accionEditarApartado,
  accionEditarItem,
} from "./acciones";
import { BotonEliminar } from "./boton-eliminar";
import { CAMPOS_APARTADO, CAMPOS_ITEM, valoresDe } from "./campos";
import { FormularioContenido } from "./formulario-contenido";

/** Formulario plegado: la página muestra la lista y cada edición se abre a demanda. */
function Plegable({ resumen, children }: { resumen: string; children: ReactNode }) {
  return (
    <details className="rounded border border-border p-3">
      <summary className="cursor-pointer text-label-lg text-corporate">{resumen}</summary>
      <div className="mt-4">{children}</div>
    </details>
  );
}

/**
 * Apartados e ítems de una norma (M7): alta, edición y eliminación. Lo que ya tiene
 * respuestas en una evaluación no se puede eliminar: la base lo impide y se avisa.
 */
export function ListaVerificacionAdmin({ norma }: { norma: NormaConApartados }) {
  const totalItems = contarItems(norma);

  return (
    <>
      <Card
        titulo="Lista de verificación"
        descripcion={`${norma.apartados.length} apartados · ${totalItems} ítems`}
        acciones={
          totalItems < MINIMO_ITEMS ? (
            <Badge tono="advertencia">Faltan ítems: el mínimo por norma es {MINIMO_ITEMS}</Badge>
          ) : (
            <Badge tono="exito">Cumple el mínimo de ítems</Badge>
          )
        }
      >
        {norma.apartados.length === 0 ? (
          <p className="text-body-md text-secondary-text">Todavía no hay apartados. Agrega el primero abajo.</p>
        ) : null}

        {norma.apartados.map((apartado) => (
          <section
            key={apartado.id}
            aria-labelledby={`apartado-${apartado.id}`}
            className="flex flex-col gap-3 rounded-lg border border-border-strong p-4"
          >
            <header className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 id={`apartado-${apartado.id}`} className="font-headline text-title-lg text-on-surface">
                  <span className="font-mono text-mono-sm text-corporate">{apartado.codigo}</span> · {apartado.nombre}
                </h3>
                {apartado.proceso || apartado.actividad ? (
                  <p className="text-body-sm text-secondary-text">
                    {[apartado.proceso, apartado.actividad].filter(Boolean).join(" · ")}
                  </p>
                ) : null}
              </div>
              <BotonEliminar entidad="apartado" id={apartado.id} nombre={`el apartado ${apartado.codigo}`} />
            </header>

            <Plegable resumen={`Editar apartado ${apartado.codigo}`}>
              <FormularioContenido
                accion={accionEditarApartado}
                campos={CAMPOS_APARTADO}
                ocultos={{ id: apartado.id }}
                valores={valoresDe(CAMPOS_APARTADO, apartado)}
                texto="Guardar apartado"
              />
            </Plegable>

            {apartado.items.length === 0 ? (
              <p className="text-body-sm text-secondary-text">Este apartado no tiene ítems.</p>
            ) : (
              <ul className="flex flex-col gap-2" aria-label={`Ítems de ${apartado.codigo}`}>
                {apartado.items.map((item) => (
                  <li key={item.id} className="flex flex-col gap-2 rounded border border-border bg-surface-subtle p-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <p className="max-w-3xl text-body-md text-on-surface">
                        <span className="font-mono text-mono-sm text-corporate">{item.codigo}</span> {item.enunciado}
                        {item.productoEsperado || item.rolResponsable ? (
                          <span className="block text-body-sm text-secondary-text">
                            {[item.productoEsperado, item.rolResponsable].filter(Boolean).join(" · ")}
                          </span>
                        ) : null}
                      </p>
                      <BotonEliminar entidad="item" id={item.id} nombre={`el ítem ${item.codigo}`} />
                    </div>
                    <Plegable resumen={`Editar ítem ${item.codigo}`}>
                      <FormularioContenido
                        accion={accionEditarItem}
                        campos={CAMPOS_ITEM}
                        ocultos={{ id: item.id }}
                        valores={valoresDe(CAMPOS_ITEM, item)}
                        texto="Guardar ítem"
                      />
                    </Plegable>
                  </li>
                ))}
              </ul>
            )}

            <Plegable resumen={`Agregar ítem a ${apartado.codigo}`}>
              <FormularioContenido
                accion={accionCrearItem}
                campos={CAMPOS_ITEM}
                ocultos={{ apartadoId: apartado.id }}
                valores={{ orden: apartado.items.length + 1 }}
                texto="Agregar ítem"
              />
            </Plegable>
          </section>
        ))}
      </Card>

      <Card titulo="Nuevo apartado" descripcion="Un grupo de ítems, p. ej. un proceso o una actividad de la norma.">
        <FormularioContenido
          accion={accionCrearApartado}
          campos={CAMPOS_APARTADO}
          ocultos={{ normaId: norma.id }}
          valores={{ orden: norma.apartados.length + 1 }}
          texto="Agregar apartado"
        />
      </Card>
    </>
  );
}
