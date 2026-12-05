import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Manrope } from "next/font/google";
import { MarcoApp } from "@/components/marco/marco-app";
import { gruposPara } from "@/components/marco/navegacion";
import { UsuarioCabecera } from "@/components/marco/usuario-cabecera";
import { getUsuarioActual } from "@/services/auth";
import "./globals.css";

// Tipografías del sistema de diseño; globals.css las expone como font-sans, font-headline y font-mono.
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope", display: "swap" });
const jetbrainsMono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains-mono", display: "swap" });

export const metadata: Metadata = {
  title: "ISO-Guía 29110",
  description:
    "Biblioteca, listas de verificación y tablero de estado de la familia ISO/IEC 29110.",
};

/**
 * Layout raíz. Con sesión muestra la estructura completa (barra lateral, cabecera
 * con usuario y rol); sin sesión (solo /login) muestra la página sola.
 * Cada página sigue llamando a requireRol: ocultar enlaces no es control de acceso.
 */
export default async function RootLayout({ children }: LayoutProps<"/">) {
  const usuario = await getUsuarioActual();

  return (
    <html
      lang="es"
      className={`${inter.variable} ${manrope.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <a
          href="#contenido"
          className="sr-only z-50 rounded bg-corporate px-4 py-2 text-label-lg text-on-corporate focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          Saltar al contenido
        </a>
        {usuario ? (
          <MarcoApp grupos={gruposPara(usuario.rol)} cabecera={<UsuarioCabecera usuario={usuario} />}>
            {children}
          </MarcoApp>
        ) : (
          <main id="contenido" tabIndex={-1} className="flex flex-1 flex-col">
            {children}
          </main>
        )}
      </body>
    </html>
  );
}
