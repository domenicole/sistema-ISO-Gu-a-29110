import type { SelectHTMLAttributes } from "react";
import { Campo, estilosControl, type PropsCampo } from "./campo";

export interface Opcion {
  valor: string;
  etiqueta: string;
}

export type SelectProps = PropsCampo &
  Omit<SelectHTMLAttributes<HTMLSelectElement>, "id"> & {
    opciones: Opcion[];
    /** Primera opción vacía, p. ej. «Selecciona un perfil». */
    vacia?: string;
  };

/** Lista desplegable nativa (operable con teclado) con etiqueta y error accesibles. */
export function Select({
  etiqueta,
  ayuda,
  error,
  id,
  opciones,
  vacia,
  className = "",
  ...props
}: SelectProps) {
  return (
    <Campo etiqueta={etiqueta} ayuda={ayuda} error={error} id={id}>
      {({ id: idControl, describedBy }) => (
        <select
          id={idControl}
          aria-describedby={describedBy}
          aria-invalid={error ? true : undefined}
          className={`${estilosControl} ${className}`}
          {...props}
        >
          {vacia ? <option value="">{vacia}</option> : null}
          {opciones.map((opcion) => (
            <option key={opcion.valor} value={opcion.valor}>
              {opcion.etiqueta}
            </option>
          ))}
        </select>
      )}
    </Campo>
  );
}
