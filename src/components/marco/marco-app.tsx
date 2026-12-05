"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Icono } from "@/components/ui/icono";
import { enlaceActivo, type GrupoNav } from "./navegacion";

// Sobre el azul marino el foco azul corporativo no contrasta: se usa blanco.
const focoSobreMarino = "focus-visible:outline-on-primary";

/**
 * Estructura de la aplicación con sesión: barra lateral (navegación principal),
 * cabecera fija y <main id="contenido">, destino del enlace «Saltar al contenido».
 * En pantallas < 1024 px la barra se abre como panel con el botón «Menú»;
 * se cierra con Escape, con el fondo o al navegar.
 */
export function MarcoApp({
  grupos,
  cabecera,
  children,
}: {
  grupos: GrupoNav[];
  cabecera: ReactNode;
  children: ReactNode;
}) {
  const ruta = usePathname();
  const activo = enlaceActivo(ruta, grupos);
  // Se guarda la ruta en la que se abrió: al navegar deja de coincidir y el panel se cierra solo.
  const [abiertoEn, setAbiertoEn] = useState<string | null>(null);
  const abierto = abiertoEn === ruta;
  const botonMenu = useRef<HTMLButtonElement>(null);

  function cerrar() {
    // flushSync: el contenido deja de ser inert antes de devolverle el foco al botón.
    flushSync(() => setAbiertoEn(null));
    botonMenu.current?.focus();
  }

  function alPresionarTecla(evento: KeyboardEvent) {
    if (abierto && evento.key === "Escape") cerrar();
  }

  return (
    <div className="flex min-h-screen flex-1" onKeyDown={alPresionarTecla}>
      <aside
        id="barra-lateral"
        aria-label="Barra lateral"
        className={`w-64 shrink-0 flex-col bg-primary text-on-primary lg:sticky lg:top-0 lg:flex lg:h-screen ${
          abierto ? "fixed inset-y-0 left-0 z-40 flex overflow-y-auto" : "hidden"
        }`}
      >
        <div className="flex h-16 items-center justify-between gap-3 border-b border-on-primary/10 px-6">
          <Link href="/" className={`flex items-center gap-3 rounded ${focoSobreMarino}`}>
            <span className="inline-flex size-9 items-center justify-center rounded bg-corporate text-on-corporate">
              <Icono nombre="shield-check" className="size-5" />
            </span>
            <span className="flex flex-col">
              <span className="font-headline text-title-lg leading-tight">ISO-Guía 29110</span>
              <span className="text-label-md text-on-primary/70">Gestión normativa</span>
            </span>
          </Link>
          {abierto ? (
            <button
              type="button"
              onClick={cerrar}
              aria-label="Cerrar menú"
              autoFocus
              className={`inline-flex size-9 items-center justify-center rounded text-on-primary/80 hover:bg-on-primary/10 lg:hidden ${focoSobreMarino}`}
            >
              <Icono nombre="x" className="size-5" />
            </button>
          ) : null}
        </div>

        <nav aria-label="Navegación principal" className="flex flex-col gap-6 p-4">
          {grupos.map((grupo) => (
            <div key={grupo.titulo}>
              <p className="mb-2 px-3 text-label-sm tracking-wider text-on-primary/70 uppercase">
                {grupo.titulo}
              </p>
              <ul className="flex flex-col gap-1">
                {grupo.enlaces.map((enlace) => {
                  const esActivo = enlace.href === activo;
                  return (
                    <li key={enlace.href}>
                      <Link
                        href={enlace.href}
                        aria-current={esActivo ? "page" : undefined}
                        className={`flex items-center gap-3 rounded px-3 py-2.5 text-label-lg transition-colors duration-120 ease-state-change ${focoSobreMarino} ${
                          esActivo
                            ? "bg-corporate text-on-corporate"
                            : "text-on-primary/80 hover:bg-on-primary/10 hover:text-on-primary"
                        }`}
                      >
                        <Icono nombre={enlace.icono} className="size-4" />
                        {enlace.etiqueta}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      </aside>

      {abierto ? (
        // Fondo del panel móvil: clic para cerrar. El teclado usa Escape o «Cerrar menú».
        <div aria-hidden="true" onClick={cerrar} className="fixed inset-0 z-30 bg-primary/50 lg:hidden" />
      ) : null}

      {/* inert: con el panel móvil abierto, el resto de la página no recibe foco. */}
      <div inert={abierto} className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-border bg-surface px-4 sm:px-6">
          <button
            ref={botonMenu}
            type="button"
            onClick={() => setAbiertoEn(ruta)}
            aria-controls="barra-lateral"
            aria-expanded={abierto}
            className="inline-flex h-9 items-center gap-2 rounded border border-border px-3 text-label-lg text-on-surface-subtle hover:bg-surface-subtle lg:hidden"
          >
            <Icono nombre="menu" className="size-5" />
            Menú
          </button>
          <div className="ml-auto">{cabecera}</div>
        </header>

        <main id="contenido" tabIndex={-1} className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
