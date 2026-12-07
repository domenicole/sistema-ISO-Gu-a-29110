import { Badge, type TonoBadge } from "@/components/ui/badge";
import type { EstadoAplicacion } from "@/domain/cumplimiento";

const TONO: Record<EstadoAplicacion, TonoBadge> = {
  "No iniciado": "neutral",
  "En inicio": "peligro",
  "En progreso": "advertencia",
  "Casi conforme": "info",
  Conforme: "exito",
};

const PORCENTAJE = new Intl.NumberFormat("es", { minimumFractionDigits: 0, maximumFractionDigits: 2 });

/** «62,5 %»: porcentaje con hasta 2 decimales y coma decimal. */
export function formatearPorcentaje(valor: number): string {
  return `${PORCENTAJE.format(valor)} %`;
}

/** Estado de aplicación (RF-10). El texto siempre va visible: el color no es el único indicador. */
export function EstadoBadge({ estado }: { estado: EstadoAplicacion }) {
  return <Badge tono={TONO[estado]}>{estado}</Badge>;
}
