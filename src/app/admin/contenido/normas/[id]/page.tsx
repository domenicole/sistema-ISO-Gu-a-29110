import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BotonEliminar } from "@/components/contenido/boton-eliminar";
import { FormularioNorma } from "@/components/contenido/formulario-norma";
import { ListaVerificacionAdmin } from "@/components/contenido/lista-verificacion-admin";
import { estilosBoton } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EncabezadoPagina } from "@/components/ui/estados";
import { requireRol } from "@/services/auth";
import { listarFamilias, listarNormas, obtenerNormaPorId } from "@/services/contenido";

export const metadata: Metadata = { title: "Editar norma · ISO-Guía 29110" };

/** Edición de una norma (M7): sus datos y su lista de verificación. */
export default async function PaginaEditarNorma({ params }: PageProps<"/admin/contenido/normas/[id]">) {
  await requireRol("administrador");
  const { id } = await params;
  const [norma, familias, normas] = await Promise.all([obtenerNormaPorId(id), listarFamilias(), listarNormas()]);
  if (!norma) notFound();

  return (
    <>
      <Link href="/admin/contenido" className="text-label-md text-corporate hover:text-corporate-hover">
        ← Volver a contenido
      </Link>
      <EncabezadoPagina
        titulo={norma.codigo}
        descripcion={norma.titulo}
        acciones={
          <>
            <Link href={`/normas/${norma.slug}`} className={estilosBoton("secundario")}>
              Ver ficha
            </Link>
            <BotonEliminar entidad="norma" id={norma.id} nombre={`la norma ${norma.codigo}`} volver />
          </>
        }
      />
      <Card titulo="Datos de la norma">
        <FormularioNorma
          norma={norma}
          familias={familias}
          tipos={[...new Set(normas.map((otra) => otra.tipo))]}
          otras={normas.filter((otra) => otra.id !== norma.id)}
        />
      </Card>
      <ListaVerificacionAdmin norma={norma} />
    </>
  );
}
