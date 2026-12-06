import type { Metadata } from "next";
import Link from "next/link";
import { MapaFamilia } from "@/components/biblioteca/mapa-familia";
import { estilosBoton } from "@/components/ui/button";
import { EncabezadoPagina } from "@/components/ui/estados";
import { requireRol } from "@/services/auth";
import { listarFamilias, listarNormas } from "@/services/contenido";

export const metadata: Metadata = { title: "Mapa de la familia · ISO-Guía 29110" };

/**
 * Mapa de la familia (M1, RF-03): un mapa por familia registrada, generado
 * desde los datos. Todos los roles pueden consultarlo.
 */
export default async function PaginaMapa() {
  await requireRol();
  const [familias, normas] = await Promise.all([listarFamilias(), listarNormas()]);
  const porSlug = new Map(normas.map((norma) => [norma.slug, norma]));

  return (
    <>
      <EncabezadoPagina
        titulo="Mapa de la familia"
        descripcion="Partes de cada familia agrupadas por tipo y las relaciones entre ellas."
        acciones={
          <Link href="/biblioteca" className={estilosBoton("secundario")}>
            Ver índice
          </Link>
        }
      />
      {familias.map((familia) => (
        <MapaFamilia
          key={familia.id}
          familia={familia}
          normas={normas.filter((norma) => norma.familiaId === familia.id)}
          todas={porSlug}
        />
      ))}
    </>
  );
}
