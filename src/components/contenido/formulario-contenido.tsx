"use client";

import { useActionState } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { EstadoFormulario } from "./acciones";
import type { CampoFormulario } from "./campos";
import { PieFormulario } from "./pie-formulario";

/**
 * Formulario de alta o edición para familias, apartados e ítems: los campos los
 * describe `campos` (ver campos.ts) y la acción la elige la página.
 */
export function FormularioContenido({
  accion,
  campos,
  ocultos = {},
  valores = {},
  texto,
}: {
  accion: (previo: EstadoFormulario, datos: FormData) => Promise<EstadoFormulario>;
  campos: CampoFormulario[];
  /** Ids que acompañan al envío (la fila que se edita o su padre). */
  ocultos?: Record<string, string>;
  /** Valores guardados, al editar. */
  valores?: Record<string, string | number>;
  texto: string;
}) {
  const [estado, enviar, pendiente] = useActionState(accion, {});
  // Tras un error se muestra lo escrito; si no, lo guardado.
  const valor = (nombre: string) => String(estado.valores?.[nombre] ?? valores[nombre] ?? "");

  return (
    <form action={enviar} className="flex flex-col gap-4">
      {Object.entries(ocultos).map(([nombre, valorOculto]) => (
        <input key={nombre} type="hidden" name={nombre} value={valorOculto} />
      ))}
      <div className="grid items-start gap-4 md:grid-cols-2">
        {campos.map(({ nombre, etiqueta, ayuda, tipo = "texto", requerido = false }) =>
          tipo === "area" ? (
            <div key={nombre} className="md:col-span-2">
              <Textarea etiqueta={etiqueta} ayuda={ayuda} name={nombre} required={requerido} defaultValue={valor(nombre)} />
            </div>
          ) : (
            <Input
              key={nombre}
              etiqueta={etiqueta}
              ayuda={ayuda}
              name={nombre}
              required={requerido}
              autoComplete="off"
              {...(tipo === "numero" ? { type: "number", min: 0, step: 1 } : {})}
              defaultValue={valor(nombre)}
            />
          ),
        )}
      </div>
      <PieFormulario estado={estado} pendiente={pendiente} texto={texto} />
    </form>
  );
}
