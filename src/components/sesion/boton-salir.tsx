import { accionCerrarSesion } from "./acciones";
import { botonSecundario } from "./estilos";

/** Botón de cierre de sesión; funciona también sin JavaScript. */
export function BotonSalir() {
  return (
    <form action={accionCerrarSesion}>
      <button type="submit" className={botonSecundario}>
        Cerrar sesión
      </button>
    </form>
  );
}
