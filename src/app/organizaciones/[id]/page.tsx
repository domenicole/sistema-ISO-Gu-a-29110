import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { HistorialEvaluaciones } from "@/components/evaluaciones/historial-evaluaciones";
import { BotonEliminar } from "@/components/organizaciones/boton-eliminar";
import { FormularioOrganizacion } from "@/components/organizaciones/formulario-organizacion";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EncabezadoPagina } from "@/components/ui/estados";
import { formatearFecha } from "@/components/ui/formato";
import { Icono } from "@/components/ui/icono";
import { excedeVSE, LIMITE_VSE } from "@/domain/organizaciones";
import { requireRol } from "@/services/auth";
import { historialDeOrganizacion } from "@/services/evaluaciones";
import { obtenerOrganizacion, organizacionActiva, perfilesSugeridos } from "@/services/organizaciones";

export async function generateMetadata({ params }: PageProps<"/organizaciones/[id]">): Promise<Metadata> {
  const organizacion = await obtenerOrganizacion((await params).id);
  return { title: `${organizacion?.nombre ?? "Organización no encontrada"} · ISO-Guía 29110` };
}

/**
 * Datos de una organización: edición y baja para administrador y evaluador (RF-05),
 * y su historial de evaluaciones para todos los roles (RF-14).
 */
export default async function PaginaOrganizacion({ params }: PageProps<"/organizaciones/[id]">) {
  const usuario = await requireRol();
  const puedeEditar = usuario.rol === "administrador" || usuario.rol === "evaluador";
  const { id } = await params;
  const [organizacion, activa, perfiles, historial] = await Promise.all([
    obtenerOrganizacion(id),
    organizacionActiva(),
    puedeEditar ? perfilesSugeridos() : [],
    historialDeOrganizacion(id),
  ]);
  if (!organizacion) notFound();

  return (
    <>
      <Link
        href="/organizaciones"
        className="inline-flex items-center gap-1.5 text-label-md text-corporate hover:text-corporate-hover"
      >
        <Icono nombre="arrow-left" className="size-4" />
        Organizaciones
      </Link>

      <EncabezadoPagina
        titulo={organizacion.nombre}
        descripcion={`Registrada el ${formatearFecha(organizacion.creadoEn)} · ${organizacion.evaluaciones} evaluaciones`}
        acciones={
          <>
            {organizacion.id === activa?.id ? <Badge tono="info">Organización activa</Badge> : null}
            {excedeVSE(organizacion.numPersonas) ? (
              <Badge tono="advertencia">Más de {LIMITE_VSE} personas: no es VSE</Badge>
            ) : null}
          </>
        }
      />

      <Card
        titulo="Historial de evaluaciones"
        descripcion="Por norma, de la más reciente a la más antigua. Una evaluación cerrada conserva su resultado."
      >
        <HistorialEvaluaciones historial={historial} />
      </Card>

      {puedeEditar ? (
        <>
          <Card titulo="Datos de la organización">
            <FormularioOrganizacion perfiles={perfiles} organizacion={organizacion} />
          </Card>
          <Card
            titulo="Eliminar"
            descripcion="Solo se puede eliminar una organización sin evaluaciones, para no perder su historial."
          >
            {organizacion.evaluaciones > 0 ? (
              <p className="text-body-md text-on-surface">
                Tiene {organizacion.evaluaciones} evaluaciones registradas: no se puede eliminar.
              </p>
            ) : (
              <BotonEliminar id={organizacion.id} nombre={organizacion.nombre} />
            )}
          </Card>
        </>
      ) : (
        <Card titulo="Datos de la organización">
          <dl className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1">
              <dt className="text-label-md text-secondary-text">Número de personas</dt>
              <dd className="text-body-md text-on-surface">{organizacion.numPersonas}</dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="text-label-md text-secondary-text">Perfil objetivo</dt>
              <dd className="text-body-md text-on-surface">{organizacion.perfilObjetivo || "No indicado."}</dd>
            </div>
          </dl>
        </Card>
      )}
    </>
  );
}
