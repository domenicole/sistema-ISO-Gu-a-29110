import type { InputHTMLAttributes } from "react";
import { Campo, estilosControl, type PropsCampo } from "./campo";

export type InputProps = PropsCampo & Omit<InputHTMLAttributes<HTMLInputElement>, "id">;

/** Campo de texto con etiqueta visible, ayuda y mensaje de error accesibles. */
export function Input({ etiqueta, ayuda, error, id, className = "", ...props }: InputProps) {
  return (
    <Campo etiqueta={etiqueta} ayuda={ayuda} error={error} id={id}>
      {({ id: idControl, describedBy }) => (
        <input
          id={idControl}
          aria-describedby={describedBy}
          aria-invalid={error ? true : undefined}
          className={`${estilosControl} ${className}`}
          {...props}
        />
      )}
    </Campo>
  );
}
