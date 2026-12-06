import type { ReactNode } from "react";
import { Icono } from "@/components/ui/icono";

/**
 * Marco de las pantallas de acceso (login y sin permiso): tarjeta centrada con la marca.
 * Colores y tipografías son los globales (globals.css), también en modo oscuro.
 * Es un <div>: el <main id="contenido"> lo pone el layout raíz (JEA-01).
 */
export function MarcoSesion({
  titulo,
  descripcion,
  children,
}: {
  titulo: string;
  descripcion: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-12">
      <div className="flex w-full max-w-sm flex-col gap-6 rounded-lg border border-border bg-surface p-8 shadow-card">
        <header className="flex flex-col items-center gap-3 text-center">
          <span className="flex size-12 items-center justify-center rounded bg-corporate text-on-corporate">
            <Icono nombre="shield-check" className="size-6" />
          </span>
          <div>
            <h1 className="font-headline text-headline-lg text-on-surface">{titulo}</h1>
            <p className="text-secondary-text">{descripcion}</p>
          </div>
        </header>
        {children}
      </div>
    </div>
  );
}
