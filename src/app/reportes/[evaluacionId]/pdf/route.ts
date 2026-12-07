import { renderToBuffer } from "@react-pdf/renderer";
import { documentoReporte } from "@/components/reportes/reporte-pdf";
import { nombreArchivo, obtenerReporte } from "@/services/reportes";

/** Descarga el reporte de una evaluación en PDF (M6, RF-13). Exige sesión. */
export async function GET(_request: Request, { params }: RouteContext<"/reportes/[evaluacionId]/pdf">) {
  const reporte = await obtenerReporte((await params).evaluacionId);
  if (!reporte) return new Response("No se encontró la evaluación.", { status: 404 });

  const pdf = await renderToBuffer(documentoReporte(reporte));
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${nombreArchivo(reporte, "pdf")}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
