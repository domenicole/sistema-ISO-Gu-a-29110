import { Cargando } from "@/components/ui/estados";

/** Estado de carga mientras el servidor prepara la página (streaming). */
export default function Loading() {
  return <Cargando texto="Cargando página…" />;
}
