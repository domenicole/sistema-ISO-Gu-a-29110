import { NextResponse } from "next/server";
import { requireRol } from "@/services/auth";
import { abrirEvaluacion } from "@/services/evaluaciones";

/**
 * Destino del botón «Evaluar» de la ficha (contrato JEA-04 ↔ SAR-03): recibe `norma`
 * (slug) y lleva a la lista de verificación de la organización activa, creándola si
 * hace falta. Sin organización activa, lleva a elegirla. Es POST para que la precarga
 * del navegador no cree evaluaciones; responde 303 para que el navegador siga con GET.
 */
export async function POST(request: Request) {
  await requireRol("administrador", "evaluador");
  const datos = await request.formData().catch(() => null);
  const resultado = await abrirEvaluacion(datos?.get("norma"));

  const destino =
    "evaluacionId" in resultado
      ? `/evaluaciones/${resultado.evaluacionId}`
      : resultado.falta === "organizacion"
        ? `/organizaciones?norma=${encodeURIComponent(resultado.slug)}`
        : "/biblioteca";
  return NextResponse.redirect(new URL(destino, request.url), 303);
}
