"use client";

import { MensajeError } from "@/components/ui/estados";

/**
 * Error inesperado en una página. No muestra el detalle técnico (en producción
 * Next.js lo oculta); el código digest sirve para buscarlo en los registros.
 */
export default function ErrorPagina({ error, retry }: { error: unknown; retry: () => void }) {
  const digest = error instanceof Error && "digest" in error ? String(error.digest) : null;
  return (
    <MensajeError titulo="No se pudo cargar esta página" alReintentar={() => retry()}>
      <p>Inténtalo de nuevo. Si el problema continúa, avisa al administrador.</p>
      {digest ? <p className="font-mono text-mono-sm">Código: {digest}</p> : null}
    </MensajeError>
  );
}
