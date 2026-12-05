import { NextResponse, type NextRequest } from "next/server";
import { refrescarSesion } from "@/lib/supabase/proxy";

/**
 * Exige sesión en todo el sitio salvo /login (CONTEXTO, sección 7).
 * Es solo un filtro: el rol y la cuenta activa se comprueban con requireRol
 * (y, desde DOM-04, también con RLS).
 */
export async function proxy(request: NextRequest) {
  const { haySesion, aplicarCambios } = await refrescarSesion(request);

  return aplicarCambios(
    haySesion || request.nextUrl.pathname === "/login"
      ? NextResponse.next({ request })
      : NextResponse.redirect(new URL("/login", request.url)),
  );
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|.*\\.(?:ico|svg|png|jpg|jpeg|gif|webp)$).*)"],
};
