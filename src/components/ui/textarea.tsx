import type { TextareaHTMLAttributes } from "react";
import { Campo, estilosControl, type PropsCampo } from "./campo";

export type TextareaProps = PropsCampo & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "id">;

/** Texto de varias líneas con etiqueta visible, ayuda y mensaje de error accesibles. */
export function Textarea({ etiqueta, ayuda, error, id, className = "", rows = 3, ...props }: TextareaProps) {
  return (
    <Campo etiqueta={etiqueta} ayuda={ayuda} error={error} id={id}>
      {({ id: idControl, describedBy }) => (
        <textarea
          id={idControl}
          rows={rows}
          aria-describedby={describedBy}
          aria-invalid={error ? true : undefined}
          // estilosControl fija la altura de una línea: aquí la decide `rows`.
          className={`${estilosControl} h-auto py-2 ${className}`}
          {...props}
        />
      )}
    </Campo>
  );
}
