import { generarXlsx, nombreArchivo, obtenerReporte } from "@/services/reportes";

/** Descarga el reporte de una evaluación en hoja de cálculo (M6, RF-13). Exige sesión. */
export async function GET(_request: Request, { params }: RouteContext<"/reportes/[evaluacionId]/xlsx">) {
  const reporte = await obtenerReporte((await params).evaluacionId);
  if (!reporte) return new Response("No se encontró la evaluación.", { status: 404 });

  const xlsx = await generarXlsx(reporte);
  return new Response(new Uint8Array(xlsx), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${nombreArchivo(reporte, "xlsx")}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
