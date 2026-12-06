import type { ResultadoBusqueda } from "@/domain/biblioteca";
import { Badge } from "@/components/ui/badge";
import { SinResultados } from "@/components/ui/estados";
import { TarjetaNorma } from "./tarjeta-norma";

const ITEMS_VISIBLES = 3;

/** Resultados del buscador; el total se anuncia a los lectores de pantalla (role="status"). */
export function ResultadosBusqueda({ consulta, resultados }: { consulta: string; resultados: ResultadoBusqueda[] }) {
  const total = resultados.length;
  return (
    <section aria-labelledby="titulo-resultados" className="flex flex-col gap-4">
      <h2 id="titulo-resultados" className="font-headline text-headline-md text-on-surface">
        Resultados de la búsqueda
      </h2>
      <p role="status" className="text-body-md text-on-surface-subtle">
        {total === 0
          ? `Ninguna norma coincide con «${consulta}».`
          : `${total} ${total === 1 ? "norma coincide" : "normas coinciden"} con «${consulta}».`}
      </p>

      {total === 0 ? (
        <SinResultados titulo="Sin resultados">
          Prueba con otra palabra, con menos términos o revisa el índice completo.
        </SinResultados>
      ) : (
        <ul className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {resultados.map(({ norma, campos, items }) => (
            <li key={norma.id}>
              <TarjetaNorma norma={norma}>
                <p className="flex flex-wrap items-center gap-2 text-label-md text-secondary-text">
                  Coincide en:
                  {campos.map((campo) => (
                    <Badge key={campo} tono="info">
                      {campo}
                    </Badge>
                  ))}
                </p>
                {items.length > 0 ? (
                  <ul className="flex flex-col gap-1 border-t border-border pt-2 text-body-sm text-on-surface">
                    {items.slice(0, ITEMS_VISIBLES).map((item) => (
                      <li key={item.id}>
                        <span className="font-mono text-mono-sm text-corporate">{item.codigo}</span> {item.enunciado}
                      </li>
                    ))}
                    {items.length > ITEMS_VISIBLES ? (
                      <li className="text-secondary-text">
                        y {items.length - ITEMS_VISIBLES} ítems más
                      </li>
                    ) : null}
                  </ul>
                ) : null}
              </TarjetaNorma>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
