import { Inter, Manrope } from "next/font/google";
import type { ReactNode } from "react";

const inter = Inter({ subsets: ["latin"] });
const manrope = Manrope({ subsets: ["latin"] });

/**
 * Marco de las pantallas de acceso (login y sin permiso): tarjeta centrada con la marca.
 * El estilo es local a estas pantallas; no cambia el global. El diseño es solo claro.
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
    <div
      className={`${inter.className} flex flex-1 flex-col items-center justify-center bg-[#F3F6FA] px-4 py-12 text-sm text-[#263445] scheme-light`}
    >
      <div className="flex w-full max-w-sm flex-col gap-6 rounded-xl border border-[#E2E8F0] bg-white p-8 shadow-[0_1px_2px_rgba(20,45,78,0.04)]">
        <header className="flex flex-col items-center gap-3 text-center">
          <span className="flex size-12 items-center justify-center rounded-lg bg-[#245B9E] text-white">
            {/* Icono «shield-check» de Lucide. */}
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              className="size-6"
            >
              <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
              <path d="m9 12 2 2 4-4" />
            </svg>
          </span>
          <div>
            <h1 className={`${manrope.className} text-2xl font-bold tracking-tight text-[#142D4E]`}>
              {titulo}
            </h1>
            <p className="text-[#64748B]">{descripcion}</p>
          </div>
        </header>
        {children}
      </div>
    </div>
  );
}
