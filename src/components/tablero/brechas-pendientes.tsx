import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { estilosBoton } from "@/components/ui/button";
import { SinResultados } from "@/components/ui/estados";
import { Select } from "@/components/ui/select";
import { Table, Td, Th } from "@/components/ui/table";
import { ETIQUETA_VALOR } from "@/domain/evaluaciones";
import { filtrarBrechas, sinAccion, type Brecha, type FiltroBrechas } from "@/domain/brechas";

/**
 * Brechas pendientes (RF-12): ítems NC y P con norma, proceso, responsable y acción de
 * mejora. Los filtros son un formulario GET: funcionan sin JavaScript y con teclado, y la
 * URL filtrada se puede compartir. Las brechas sin acción de mejora se señalan con texto.
 */
export function BrechasPendientes({
  brechas,
  filtro,
  ruta,
}: {
  brechas: Brecha[];
  filtro: FiltroBrechas;
  ruta: string;
}) {
  if (brechas.length === 0) {
    return (
      <SinResultados titulo="No hay brechas pendientes.">
        Aparecen aquí los ítems marcados «No cumple» o «Cumple parcialmente» en la última evaluación.
      </SinResultados>
    );
  }

  const visibles = filtrarBrechas(brechas, filtro);
  const normas = [...new Map(brechas.map((b) => [b.norma.slug, b.norma.codigo]))];
  const procesos = [...new Set(brechas.map((b) => b.proceso))];
  const sinAccionTotal = brechas.filter(sinAccion).length;

  return (
    <div className="flex flex-col gap-4">
      <p className="text-body-md text-on-surface">
        {brechas.length} brechas en total; <strong>{sinAccionTotal} sin acción de mejora</strong>.
      </p>

      <form method="get" action={`${ruta}#brechas`} className="grid items-end gap-4 sm:grid-cols-3">
        <Select
          etiqueta="Norma"
          name="norma"
          vacia="Todas"
          defaultValue={filtro.norma ?? ""}
          opciones={normas.map(([valor, etiqueta]) => ({ valor, etiqueta }))}
        />
        <Select
          etiqueta="Proceso"
          name="proceso"
          vacia="Todos"
          defaultValue={filtro.proceso ?? ""}
          opciones={procesos.map((proceso) => ({ valor: proceso, etiqueta: proceso }))}
        />
        <Select
          etiqueta="Respuesta"
          name="valor"
          vacia="NC y P"
          defaultValue={filtro.valor ?? ""}
          opciones={[
            { valor: "NC", etiqueta: ETIQUETA_VALOR.NC },
            { valor: "P", etiqueta: ETIQUETA_VALOR.P },
          ]}
        />
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 sm:col-span-3">
          <label className="flex h-10 items-center gap-2 text-label-lg text-on-surface">
            <input
              type="checkbox"
              name="sinAccion"
              value="1"
              defaultChecked={filtro.soloSinAccion}
              className="size-4 accent-corporate"
            />
            Solo sin acción de mejora
          </label>
          <div className="flex gap-3">
            <button type="submit" className={estilosBoton("primario")}>
              Filtrar
            </button>
            <Link href={`${ruta}#brechas`} className={estilosBoton("secundario")}>
              Quitar filtros
            </Link>
          </div>
        </div>
      </form>

      {visibles.length === 0 ? (
        <SinResultados titulo="Ninguna brecha coincide con los filtros." />
      ) : (
        <Table titulo={`Brechas pendientes: ${visibles.length} de ${brechas.length}`}>
          <thead>
            <tr>
              <Th>Ítem</Th>
              <Th>Norma y proceso</Th>
              <Th>Respuesta</Th>
              <Th>Responsable</Th>
              <Th>Acción de mejora</Th>
            </tr>
          </thead>
          <tbody>
            {visibles.map((brecha) => (
              <tr key={`${brecha.evaluacionId}-${brecha.item.id}`}>
                <th scope="row" className="border-b border-border px-4 py-3 text-left align-top text-body-md">
                  <Link
                    href={`/evaluaciones/${brecha.evaluacionId}`}
                    className="text-title-md text-corporate hover:text-corporate-hover"
                  >
                    {brecha.item.codigo}
                  </Link>
                  <span className="block text-body-sm text-on-surface-subtle">{brecha.item.enunciado}</span>
                </th>
                <Td>
                  {brecha.norma.codigo}
                  <span className="block text-body-sm text-secondary-text">{brecha.proceso}</span>
                </Td>
                <Td>
                  <Badge tono={brecha.valor === "NC" ? "peligro" : "advertencia"}>{ETIQUETA_VALOR[brecha.valor]}</Badge>
                </Td>
                <Td>{brecha.responsable || "Sin asignar"}</Td>
                <Td>{sinAccion(brecha) ? <Badge tono="peligro">Sin acción de mejora</Badge> : brecha.accionMejora}</Td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </div>
  );
}
