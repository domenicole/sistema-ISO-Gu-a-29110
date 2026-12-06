import { Button } from "@/components/ui/button";
import { accionCerrarSesion } from "./acciones";

/** Botón de cierre de sesión; funciona también sin JavaScript. */
export function BotonSalir() {
  return (
    <form action={accionCerrarSesion}>
      <Button type="submit" variante="secundario">
        Cerrar sesión
      </Button>
    </form>
  );
}
