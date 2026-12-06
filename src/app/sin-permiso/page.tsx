import type { Metadata } from "next";
import Link from "next/link";
import { MarcoSesion } from "@/components/sesion/marco-sesion";
import { estilosBoton } from "@/components/ui/button";

export const metadata: Metadata = { title: "Sin permiso · ISO-Guía 29110" };

export default function PaginaSinPermiso() {
  return (
    <MarcoSesion
      titulo="No tienes permiso"
      descripcion="Tu rol no permite abrir esa página. Si lo necesitas, pídelo al administrador."
    >
      <Link href="/" className={estilosBoton()}>
        Volver al inicio
      </Link>
    </MarcoSesion>
  );
}
