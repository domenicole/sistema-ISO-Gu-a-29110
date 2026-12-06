"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { MensajeError } from "@/components/ui/estados";
import { Input } from "@/components/ui/input";
import { accionIniciarSesion } from "./acciones";

export function FormularioLogin() {
  const [estado, accion, pendiente] = useActionState(accionIniciarSesion, {});

  return (
    <form action={accion} className="flex flex-col gap-4">
      <Input
        etiqueta="Correo"
        name="correo"
        type="email"
        autoComplete="username"
        defaultValue={estado.correo}
        required
      />
      <Input etiqueta="Contraseña" name="clave" type="password" autoComplete="current-password" required />
      {estado.mensaje ? <MensajeError titulo={estado.mensaje} /> : null}
      <Button type="submit" disabled={pendiente}>
        {pendiente ? "Ingresando…" : "Iniciar sesión"}
      </Button>
    </form>
  );
}
