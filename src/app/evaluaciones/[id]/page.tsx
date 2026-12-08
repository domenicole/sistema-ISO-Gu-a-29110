import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BotonCerrar } from "@/components/evaluaciones/boton-cerrar";
import { BotonNuevaDesde } from "@/components/evaluaciones/boton-nueva-desde";
import { ListaVerificacion } from "@/components/evaluaciones/lista-verificacion";
import { EstadoBadge, formatearPorcentaje } from "@/components/tablero/estado";
import { cumpleSinEvidencia } from "@/domain/evaluaciones";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EncabezadoPagina, SinResultados } from "@/components/ui/estados";
import { formatearFecha } from "@/components/ui/formato";
import { Icono } from "@/components/ui/icono";
import { requireRol } from "@/services/auth";
import { obtenerEvaluacion } from "@/services/evaluaciones";

export async function generateMetadata({ params }: PageProps<"/evaluaciones/[id]">): Promise<Metadata> {
  const evaluacion = await obtenerEvaluacion((await params).id);
  return {
    title: evaluacion
      ? `${evaluacion.norma.codigo} · ${evaluacion.organizacion.nombre} · ISO-Guía 29110`
      : "Evaluación no encontrada · ISO-Guía 29110",
  };
}

/**
 * Lista de verificación de una norma para una organización (M4). Administrador y
 * evaluador marcan cada ítem con un clic y, al terminar, la cierran (RF-14); de una cerrada
 * parte la siguiente. El consultor y las evaluaciones cerradas solo se leen.
 */
export default async function PaginaEvaluacion({ params }: PageProps<"/evaluaciones/[id]">) {
  const usuario = await requireRol();
  const evaluacion = await obtenerEvaluacion((await params).id);
  if (!evaluacion) notFound();
  const { norma, organizacion } = evaluacion;
  const puedeEvaluar = usuario.rol === "administrador" || usuario.rol === "evaluador";
  const editable = puedeEvaluar && !evaluacion.cerrada;
  const totalItems = norma.apartados.reduce((suma, apartado) => suma + apartado.items.length, 0);
  const respuestas = Object.values(evaluacion.respuestas);
  const sinEvidencia = respuestas.filter(cumpleSinEvidencia).length;
  const sinResponder = totalItems - respuestas.length;

  return (
    <>
      <nav aria-label="Ruta de navegación">
        <ol className="flex flex-wrap items-center gap-1.5 text-label-md text-on-surface-subtle">
          <li>
            <Link href="/organizaciones" className="hover:text-corporate">
              Organizaciones
            </Link>
          </li>
          <li aria-hidden="true">
            <Icono nombre="chevron-right" className="size-3.5" />
          </li>
          <li>
            <Link href={`/organizaciones/${organizacion.id}`} className="hover:text-corporate">
              {organizacion.nombre}
            </Link>
          </li>
          <li aria-hidden="true">
            <Icono nombre="chevron-right" className="size-3.5" />
          </li>
          <li aria-current="page" className="text-on-surface">
            {norma.codigo}
          </li>
        </ol>
      </nav>

      <EncabezadoPagina
        titulo={`${norma.codigo} · ${norma.titulo}`}
        descripcion={`${organizacion.nombre} · ${formatearFecha(evaluacion.fecha)} · Evaluador: ${evaluacion.evaluador ?? "sin registrar"}`}
        acciones={
          <>
            <Badge tono="neutral">Cumplimiento: {formatearPorcentaje(evaluacion.porcentaje)}</Badge>
            <EstadoBadge estado={evaluacion.estado} />
            {evaluacion.cerrada ? <Badge tono="neutral">Cerrada</Badge> : null}
            <Badge tono="neutral">
              {respuestas.length} de {totalItems} ítems respondidos
            </Badge>
            {sinEvidencia > 0 ? (
              <Badge tono="advertencia">{sinEvidencia} «Cumple» sin evidencia</Badge>
            ) : null}
          </>
        }
      />

      {norma.apartados.length > 0 ? (
        <ListaVerificacion
          evaluacionId={evaluacion.id}
          apartados={norma.apartados}
          respuestas={evaluacion.respuestas}
          editable={editable}
        />
      ) : (
        <SinResultados titulo="Esta norma aún no tiene ítems en su lista de verificación." />
      )}

      {editable ? (
        <Card
          titulo="Cerrar evaluación"
          descripcion="Al cerrarla queda de solo lectura y conserva su porcentaje y estado para compararla en el historial de la organización."
        >
          {sinResponder > 0 ? (
            <p className="text-body-md text-on-surface">
              Ítems sin responder: {sinResponder}. Cuentan en el total aunque la cierres.
            </p>
          ) : null}
          <BotonCerrar evaluacionId={evaluacion.id} />
        </Card>
      ) : null}

      {puedeEvaluar && evaluacion.cerrada ? (
        <Card
          titulo="Siguiente evaluación"
          descripcion="Copia las respuestas de esta evaluación con su responsable, fecha, observación y acción de mejora, para registrar solo lo que cambió. Las evidencias no se copian: adjunta las vigentes. Si ya hay una evaluación abierta de esta norma, te lleva a ella."
        >
          <BotonNuevaDesde evaluacionId={evaluacion.id} />
        </Card>
      ) : null}
    </>
  );
}
