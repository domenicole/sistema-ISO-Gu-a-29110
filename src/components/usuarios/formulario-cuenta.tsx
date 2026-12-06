"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { MensajeError } from "@/components/ui/estados";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { accionCrearCuenta } from "./acciones";
import { OPCIONES_ROL } from "./roles";

/** Alta de cuentas: no hay registro público, las crea el administrador. */
export function FormularioCuenta() {
  const [estado, accion, pendiente] = useActionState(accionCrearCuenta, {});

  return (
    <form action={accion} className="flex flex-col gap-4">
      <div className="grid items-start gap-4 md:grid-cols-2">
        <Input
          etiqueta="Nombre"
          name="nombre"
          autoComplete="off"
          required
          maxLength={100}
          defaultValue={estado.valores?.nombre}
        />
        <Input
          etiqueta="Correo"
          name="correo"
          type="email"
          autoComplete="off"
          required
          defaultValue={estado.valores?.correo}
        />
        <Input
          etiqueta="Contraseña inicial"
          ayuda="Mínimo 8 caracteres. Entrégala a la persona por un medio privado."
          name="clave"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          maxLength={72}
        />
        {/* key: un <select> no toma un defaultValue nuevo si no se vuelve a montar. */}
        <Select
          key={estado.valores?.rol}
          etiqueta="Rol"
          ayuda="El consultor solo lee; el evaluador además evalúa."
          name="rol"
          opciones={OPCIONES_ROL}
          defaultValue={estado.valores?.rol ?? "consultor"}
        />
      </div>

      {estado.error ? <MensajeError titulo={estado.error} /> : null}
      {/* Siempre presente para que los lectores de pantalla anuncien la confirmación. */}
      <p role="status" className="text-body-md text-on-surface empty:hidden">
        {estado.creada ? `Cuenta creada: ${estado.creada}` : null}
      </p>

      <div>
        <Button type="submit" disabled={pendiente}>
          {pendiente ? "Creando…" : "Crear cuenta"}
        </Button>
      </div>
    </form>
  );
}
