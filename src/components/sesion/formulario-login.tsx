"use client";

import { useActionState } from "react";
import { accionIniciarSesion } from "./acciones";
import { botonPrimario, foco } from "./estilos";

const etiqueta = "flex flex-col gap-1.5 font-medium";
// Borde más oscuro que el de las tarjetas para que el campo se distinga (contraste 3:1).
const campo = `h-10 rounded-lg border border-[#8793A3] bg-white px-3 font-normal ${foco}`;

export function FormularioLogin() {
  const [estado, accion, pendiente] = useActionState(accionIniciarSesion, {});

  return (
    <form action={accion} className="flex flex-col gap-4">
      <label className={etiqueta}>
        Correo
        <input
          name="correo"
          type="email"
          autoComplete="username"
          defaultValue={estado.correo}
          required
          className={campo}
        />
      </label>
      <label className={etiqueta}>
        Contraseña
        <input name="clave" type="password" autoComplete="current-password" required className={campo} />
      </label>
      {/* Siempre presente para que los lectores de pantalla anuncien el mensaje. */}
      <div role="alert">
        {estado.mensaje ? (
          <p className="flex items-start gap-2 rounded-lg bg-[#FCECEC] p-3 text-[#8B2424]">
            {/* Icono «circle-alert» de Lucide: el error no depende solo del color. */}
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0"
            >
              <circle cx="12" cy="12" r="10" />
              <path d="M12 8v4M12 16h.01" />
            </svg>
            {estado.mensaje}
          </p>
        ) : null}
      </div>
      <button type="submit" disabled={pendiente} className={botonPrimario}>
        {pendiente ? "Ingresando…" : "Iniciar sesión"}
      </button>
    </form>
  );
}
