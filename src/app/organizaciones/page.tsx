import type { Metadata } from "next";
import Link from "next/link";
import { FormularioOrganizacion } from "@/components/organizaciones/formulario-organizacion";
import { SelectorActiva } from "@/components/organizaciones/selector-activa";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EncabezadoPagina, SinResultados } from "@/components/ui/estados";
import { formatearFecha } from "@/components/ui/formato";
import { Table, Td, Th } from "@/components/ui/table";
import { excedeVSE, LIMITE_VSE } from "@/domain/organizaciones";
import { requireRol } from "@/services/auth";
import { listarOrganizaciones, organizacionActiva, perfilesSugeridos } from "@/services/organizaciones";

export const metadata: Metadata = { title: "Organizaciones · ISO-Guía 29110" };

/** Registro de organizaciones o proyectos (RF-05). El consultor solo consulta. */
export default async function PaginaOrganizaciones() {
  const usuario = await requireRol();
  const puedeEditar = usuario.rol === "administrador" || usuario.rol === "evaluador";
  const [organizaciones, activa, perfiles] = await Promise.all([
    listarOrganizaciones(),
    organizacionActiva(),
    puedeEditar ? perfilesSugeridos() : [],
  ]);

  return (
    <>
      <EncabezadoPagina
        titulo="Organizaciones"
        descripcion="Organizaciones o proyectos que se autoevalúan con las listas de verificación."
      />

      {puedeEditar && organizaciones.length > 0 ? (
        <Card
          titulo="Organización activa"
          descripcion="Es la que se evalúa al pulsar «Evaluar» en la ficha de una norma."
        >
          <SelectorActiva organizaciones={organizaciones} activaId={activa?.id} />
        </Card>
      ) : null}

      {puedeEditar ? (
        <Card titulo="Nueva organización">
          <FormularioOrganizacion perfiles={perfiles} />
        </Card>
      ) : null}

      {organizaciones.length === 0 ? (
        <SinResultados titulo="Aún no hay organizaciones registradas." />
      ) : (
        <Table titulo="Organizaciones registradas">
          <thead>
            <tr>
              <Th>Organización</Th>
              <Th className="text-right">Personas</Th>
              <Th>Perfil objetivo</Th>
              <Th className="text-right">Evaluaciones</Th>
              <Th>Registrada</Th>
            </tr>
          </thead>
          <tbody>
            {organizaciones.map((organizacion) => (
              <tr key={organizacion.id}>
                <th scope="row" className="border-b border-border px-4 py-3 text-left align-top text-title-md">
                  <span className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/organizaciones/${organizacion.id}`}
                      className="text-corporate hover:text-corporate-hover"
                    >
                      {organizacion.nombre}
                    </Link>
                    {organizacion.id === activa?.id ? <Badge tono="info">Activa</Badge> : null}
                  </span>
                </th>
                <Td className="text-right tabular-nums">
                  <span className="flex flex-col items-end gap-1">
                    {organizacion.numPersonas}
                    {excedeVSE(organizacion.numPersonas) ? (
                      <Badge tono="advertencia">Más de {LIMITE_VSE}: no es VSE</Badge>
                    ) : null}
                  </span>
                </Td>
                <Td>{organizacion.perfilObjetivo || "—"}</Td>
                <Td className="text-right tabular-nums">{organizacion.evaluaciones}</Td>
                <Td className="whitespace-nowrap">{formatearFecha(organizacion.creadoEn)}</Td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </>
  );
}
