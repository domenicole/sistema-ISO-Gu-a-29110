import { NextResponse } from "next/server";
import { urlDeEvidencia } from "@/services/evidencias";

/**
 * Abre una evidencia (RF-08). Un archivo del bucket privado se entrega con una URL
 * firmada que dura un minuto y se pide en el momento, así nunca queda escrita en la página.
 */
export async function GET(request: Request, { params }: RouteContext<"/evaluaciones/evidencias/[id]">) {
  const url = await urlDeEvidencia((await params).id);
  if (!url) return new NextResponse("No se encontró la evidencia.", { status: 404 });
  return NextResponse.redirect(url);
}
