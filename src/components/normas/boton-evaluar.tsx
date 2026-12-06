import { estilosBoton } from "@/components/ui/button";
import { Icono } from "@/components/ui/icono";

/**
 * Contrato con SAR-03 (lista de verificación): el botón envía un POST a esta ruta con
 * el campo `norma` (slug). Saray crea o reutiliza la evaluación abierta de la
 * organización activa y redirige a /evaluaciones/[id] (Evaluar → opción: 2 clics).
 * Es POST y no un enlace para que la precarga del navegador no cree evaluaciones.
 */
export const RUTA_EVALUAR = "/evaluaciones/nueva";

/** Botón «Evaluar» de la ficha. La página lo muestra solo a administrador y evaluador. */
export function BotonEvaluar({ slug }: { slug: string }) {
  return (
    <form method="post" action={RUTA_EVALUAR}>
      <input type="hidden" name="norma" value={slug} />
      <button type="submit" className={estilosBoton("secundario")}>
        <Icono nombre="clipboard-check" />
        Evaluar
      </button>
    </form>
  );
}
