import { Button } from "@/components/ui/button";
import { MensajeError } from "@/components/ui/estados";
import type { EstadoFormulario } from "./acciones";

/** Errores, confirmación y botón de envío, iguales en todos los formularios de contenido. */
export function PieFormulario({
  estado,
  pendiente,
  texto,
}: {
  estado: EstadoFormulario;
  pendiente: boolean;
  texto: string;
}) {
  return (
    <>
      {estado.errores?.length ? (
        <MensajeError titulo="Revisa estos datos">
          <ul className="list-disc pl-5">
            {estado.errores.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        </MensajeError>
      ) : null}
      {/* Siempre presente para que los lectores de pantalla anuncien la confirmación. */}
      <p role="status" className="text-body-md text-on-surface empty:hidden">
        {estado.guardado}
      </p>
      <div>
        <Button type="submit" disabled={pendiente}>
          {pendiente ? "Guardando…" : texto}
        </Button>
      </div>
    </>
  );
}
