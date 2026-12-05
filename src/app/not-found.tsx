import Link from "next/link";
import { estilosBoton } from "@/components/ui/button";
import { EncabezadoPagina, SinResultados } from "@/components/ui/estados";

export default function NoEncontrada() {
  return (
    <>
      <EncabezadoPagina titulo="Página no encontrada" />
      <SinResultados titulo="La dirección no existe o todavía no está disponible.">
        <Link href="/" className={estilosBoton("primario", "mt-2")}>
          Volver al inicio
        </Link>
      </SinResultados>
    </>
  );
}
