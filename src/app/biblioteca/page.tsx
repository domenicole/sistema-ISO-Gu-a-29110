import type { Metadata } from "next";
import Link from "next/link";
import { Buscador } from "@/components/biblioteca/buscador";
import { IndiceFamilia } from "@/components/biblioteca/indice-familia";
import { ResultadosBusqueda } from "@/components/biblioteca/resultados-busqueda";
import { estilosBoton } from "@/components/ui/button";
import { EncabezadoPagina } from "@/components/ui/estados";
import { buscar } from "@/domain/biblioteca";
import { requireRol } from "@/services/auth";
import { listarFamilias, listarNormas, listarNormasConApartados } from "@/services/contenido";

export const metadata: Metadata = { title: "Biblioteca · ISO-Guía 29110" };

/**
 * Biblioteca (M1, RF-01): índice por familia y tipo, o resultados si hay ?q=.
 * Todos los roles pueden consultarla.
 */
export default async function PaginaBiblioteca({ searchParams }: PageProps<"/biblioteca">) {
  await requireRol();
  const { q } = await searchParams;
  const consulta = (Array.isArray(q) ? q[0] : q)?.trim().slice(0, 100) ?? "";

  return (
    <>
      <EncabezadoPagina
        titulo="Biblioteca"
        descripcion="Partes de cada familia de normas, organizadas por tipo como capítulos de un libro."
        acciones={
          <Link href="/biblioteca/mapa" className={estilosBoton("secundario")}>
            Ver mapa
          </Link>
        }
      />
      <Buscador consulta={consulta} />
      {consulta ? <Busqueda consulta={consulta} /> : <Indice />}
    </>
  );
}

async function Busqueda({ consulta }: { consulta: string }) {
  const normas = await listarNormasConApartados();
  return <ResultadosBusqueda consulta={consulta} resultados={buscar(normas, consulta)} />;
}

async function Indice() {
  const [familias, normas] = await Promise.all([listarFamilias(), listarNormas()]);
  return familias.map((familia) => (
    <IndiceFamilia
      key={familia.id}
      familia={familia}
      normas={normas.filter((norma) => norma.familiaId === familia.id)}
    />
  ));
}
