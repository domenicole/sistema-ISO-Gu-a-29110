import type { Metadata } from "next";
import Link from "next/link";
import { FormularioNorma } from "@/components/contenido/formulario-norma";
import { Card } from "@/components/ui/card";
import { EncabezadoPagina } from "@/components/ui/estados";
import { requireRol } from "@/services/auth";
import { listarFamilias, listarNormas } from "@/services/contenido";

export const metadata: Metadata = { title: "Nueva norma · ISO-Guía 29110" };

/** Alta de una norma (M7). Al crearla se abre su página para agregar apartados e ítems. */
export default async function PaginaNuevaNorma({ searchParams }: PageProps<"/admin/contenido/normas/nueva">) {
  await requireRol("administrador");
  const [{ familia }, familias, normas] = await Promise.all([searchParams, listarFamilias(), listarNormas()]);
  const familiaId = typeof familia === "string" ? familia : "";

  return (
    <>
      <Link href="/admin/contenido" className="text-label-md text-corporate hover:text-corporate-hover">
        ← Volver a contenido
      </Link>
      <EncabezadoPagina
        titulo="Nueva norma"
        descripcion="Después de crearla podrás agregarle apartados e ítems para su lista de verificación."
      />
      <Card>
        <FormularioNorma
          familias={familias}
          familiaId={familiaId}
          tipos={[...new Set(normas.map((norma) => norma.tipo))]}
          otras={normas}
        />
      </Card>
    </>
  );
}
