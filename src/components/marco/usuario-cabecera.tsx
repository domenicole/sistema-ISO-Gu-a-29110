import { BotonSalir } from "@/components/sesion/boton-salir";
import type { UsuarioSesion } from "@/services/auth";

const ROLES: Record<UsuarioSesion["rol"], string> = {
  administrador: "Administrador",
  evaluador: "Evaluador",
  consultor: "Consultor",
};

/** Iniciales para el avatar: «Ana María Pérez» → «AM». */
function iniciales(nombre: string): string {
  const partes = nombre.trim().split(/\s+/).filter(Boolean);
  return partes
    .slice(0, 2)
    .map((parte) => parte[0].toLocaleUpperCase("es"))
    .join("");
}

/** Bloque derecho de la cabecera: avatar, nombre, rol y cierre de sesión (DOM-03). */
export function UsuarioCabecera({ usuario }: { usuario: UsuarioSesion }) {
  return (
    <div className="flex items-center gap-3">
      <span
        aria-hidden="true"
        className="flex size-9 items-center justify-center rounded-full bg-light-blue font-headline text-title-md text-on-light-blue"
      >
        {iniciales(usuario.nombre)}
      </span>
      {/* En móvil el nombre y el rol se ocultan a la vista, no al lector de pantalla. */}
      <p className="sr-only sm:not-sr-only sm:flex sm:flex-col">
        <span className="text-title-md leading-tight text-on-surface">{usuario.nombre}</span>
        <span className="text-label-md text-secondary-text">{ROLES[usuario.rol]}</span>
      </p>
      <div className="border-l border-border pl-3">
        <BotonSalir />
      </div>
    </div>
  );
}
