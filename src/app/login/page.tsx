import type { Metadata } from "next";
import Link from "next/link";
import { BotonSalir } from "@/components/sesion/boton-salir";
import { botonPrimario } from "@/components/sesion/estilos";
import { FormularioLogin } from "@/components/sesion/formulario-login";
import { MarcoSesion } from "@/components/sesion/marco-sesion";
import { getUsuarioActual } from "@/services/auth";

export const metadata: Metadata = { title: "Iniciar sesión · ISO-Guía 29110" };

export default async function PaginaLogin() {
  const usuario = await getUsuarioActual();

  return (
    <MarcoSesion titulo="ISO-Guía 29110" descripcion="Gestión Normativa VSE">
      {usuario ? (
        <>
          <p className="text-center">
            Sesión iniciada como <strong>{usuario.nombre}</strong> ({usuario.rol}).
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/" className={botonPrimario}>
              Ir al inicio
            </Link>
            <BotonSalir />
          </div>
        </>
      ) : (
        <FormularioLogin />
      )}
    </MarcoSesion>
  );
}
