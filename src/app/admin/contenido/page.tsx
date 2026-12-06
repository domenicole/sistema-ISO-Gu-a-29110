import type { Metadata } from "next";
import Link from "next/link";
import { accionCrearFamilia, accionEditarFamilia } from "@/components/contenido/acciones";
import { BotonEliminar } from "@/components/contenido/boton-eliminar";
import { CAMPOS_FAMILIA, valoresDe } from "@/components/contenido/campos";
import { FormularioContenido } from "@/components/contenido/formulario-contenido";
import { estilosBoton } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EncabezadoPagina } from "@/components/ui/estados";
import { Table, Td, Th } from "@/components/ui/table";
import { contarItems } from "@/domain/contenido";
import { requireRol } from "@/services/auth";
import { listarFamilias, listarNormasConApartados } from "@/services/contenido";

export const metadata: Metadata = { title: "Contenido · ISO-Guía 29110" };

/**
 * Administración de contenido (M7, RF-15): familias y sus normas. Lo que se registra
 * aquí aparece en la biblioteca, el mapa, las fichas y las listas de verificación.
 */
export default async function PaginaContenido() {
  await requireRol("administrador");
  const [familias, normas] = await Promise.all([listarFamilias(), listarNormasConApartados()]);

  return (
    <>
      <EncabezadoPagina
        titulo="Contenido"
        descripcion="Familias, normas, apartados e ítems. Lo que registres aquí aparece en la biblioteca, las fichas y las listas de verificación."
      />
      <Card titulo="Nueva familia" descripcion="Por ejemplo, otra familia ISO que se quiera evaluar.">
        <FormularioContenido accion={accionCrearFamilia} campos={CAMPOS_FAMILIA} texto="Crear familia" />
      </Card>

      {familias.map((familia) => {
        const propias = normas.filter((norma) => norma.familiaId === familia.id);
        return (
          <Card
            key={familia.id}
            titulo={`${familia.codigo} · ${familia.nombre}`}
            descripcion={`${propias.length} ${propias.length === 1 ? "norma" : "normas"}`}
            acciones={
              <div className="flex flex-wrap items-start gap-3">
                <Link
                  href={`/admin/contenido/normas/nueva?familia=${familia.id}`}
                  className={estilosBoton("primario")}
                  aria-label={`Nueva norma en ${familia.codigo}`}
                >
                  Nueva norma
                </Link>
                <BotonEliminar entidad="familia" id={familia.id} nombre={`la familia ${familia.codigo}`} />
              </div>
            }
          >
            <details className="rounded border border-border p-4">
              <summary className="cursor-pointer text-label-lg text-corporate">Editar familia {familia.codigo}</summary>
              <div className="mt-4">
                <FormularioContenido
                  accion={accionEditarFamilia}
                  campos={CAMPOS_FAMILIA}
                  ocultos={{ id: familia.id }}
                  valores={valoresDe(CAMPOS_FAMILIA, familia)}
                  texto="Guardar familia"
                />
              </div>
            </details>

            {propias.length === 0 ? (
              <p className="text-body-md text-secondary-text">Esta familia todavía no tiene normas.</p>
            ) : (
              <Table titulo={`Normas de ${familia.codigo}`}>
                <thead>
                  <tr>
                    <Th>Código</Th>
                    <Th>Título</Th>
                    <Th>Tipo</Th>
                    <Th className="text-right">Apartados</Th>
                    <Th className="text-right">Ítems</Th>
                    <Th>
                      <span className="sr-only">Acciones</span>
                    </Th>
                  </tr>
                </thead>
                <tbody>
                  {propias.map((norma) => (
                    <tr key={norma.id}>
                      <Td className="font-mono text-mono-sm text-corporate">{norma.codigo}</Td>
                      <Td>{norma.titulo}</Td>
                      <Td className="text-on-surface-subtle">{norma.tipo}</Td>
                      <Td className="text-right tabular-nums">{norma.apartados.length}</Td>
                      <Td className="text-right tabular-nums">
                        {contarItems(norma)}
                      </Td>
                      <Td>
                        <Link
                          href={`/admin/contenido/normas/${norma.id}`}
                          className="text-label-lg text-corporate hover:text-corporate-hover"
                          aria-label={`Editar ${norma.codigo}`}
                        >
                          Editar
                        </Link>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
          </Card>
        );
      })}
    </>
  );
}
