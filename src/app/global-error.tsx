"use client";

import { MensajeError } from "@/components/ui/estados";
import "./globals.css";

/**
 * Error en el propio layout raíz (por ejemplo, Supabase no responde al leer la sesión).
 * Reemplaza al layout, por eso define <html> y <body>.
 */
export default function ErrorGlobal({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="es">
      <body className="flex min-h-screen items-center justify-center p-6">
        <title>Error · ISO-Guía 29110</title>
        <main className="w-full max-w-md">
          <MensajeError titulo="La aplicación no está disponible" alReintentar={() => retry()}>
            <p>No se pudo conectar con el servidor. Inténtalo de nuevo en unos minutos.</p>
          </MensajeError>
        </main>
      </body>
    </html>
  );
}
