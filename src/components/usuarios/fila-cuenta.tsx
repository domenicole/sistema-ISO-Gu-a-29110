"use client";

import { useActionState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { estilosControl } from "@/components/ui/campo";
import { Td } from "@/components/ui/table";
import type { Cuenta } from "@/services/usuarios";
import { accionCambiarCuenta } from "./acciones";
import { OPCIONES_ROL } from "./roles";

/** Una cuenta de la lista, con sus controles para cambiar el rol y activar o desactivar. */
export function FilaCuenta({ cuenta, esPropia }: { cuenta: Cuenta; esPropia: boolean }) {
  const [estado, accion, pendiente] = useActionState(accionCambiarCuenta, {});
  const { id, nombre, correo, rol, activo } = cuenta;

  return (
    <tr>
      <th scope="row" className="border-b border-border px-4 py-3 text-left align-top text-title-md">
        {nombre}
        {esPropia ? <span className="text-secondary-text"> (tú)</span> : null}
      </th>
      <Td>{correo}</Td>
      <Td>
        <form action={accion} className="flex items-center gap-2">
          <input type="hidden" name="id" value={id} />
          <div className="w-40">
            {/* key: tras guardar, el <select> se vuelve a montar con el rol real. */}
            <select
              key={rol}
              name="rol"
              defaultValue={rol}
              aria-label={`Rol de ${nombre}`}
              className={estilosControl}
            >
              {OPCIONES_ROL.map((opcion) => (
                <option key={opcion.valor} value={opcion.valor}>
                  {opcion.etiqueta}
                </option>
              ))}
            </select>
          </div>
          <Button
            type="submit"
            variante="secundario"
            disabled={pendiente}
            aria-label={`Guardar rol de ${nombre}`}
          >
            Guardar
          </Button>
        </form>
        {/* Siempre presente para que los lectores de pantalla anuncien el mensaje. */}
        <p role="alert" className="mt-2 max-w-72 text-body-sm text-on-danger-container empty:hidden">
          {estado.mensaje}
        </p>
      </Td>
      <Td>
        <Badge tono={activo ? "exito" : "neutral"}>{activo ? "Activa" : "Desactivada"}</Badge>
      </Td>
      <Td>
        <form action={accion}>
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="activo" value={String(!activo)} />
          <Button
            type="submit"
            variante={activo ? "peligro" : "secundario"}
            disabled={pendiente}
            aria-label={`${activo ? "Desactivar" : "Activar"} a ${nombre}`}
          >
            {activo ? "Desactivar" : "Activar"}
          </Button>
        </form>
      </Td>
    </tr>
  );
}
