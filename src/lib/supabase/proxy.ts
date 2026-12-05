import { createServerClient, type SetAllCookies } from "@supabase/ssr";
import type { NextRequest, NextResponse } from "next/server";
import type { Database } from "./database.types";
import { configPublica } from "./env";

/**
 * Refresca el token si venció y dice si la petición trae una sesión válida.
 * `aplicarCambios` copia las cookies y cabeceras de la sesión a la respuesta que se envíe.
 */
export async function refrescarSesion(request: NextRequest) {
  const cookies: Parameters<SetAllCookies>[0] = [];
  const cabeceras: Record<string, string> = {};
  const { url, clave } = configPublica();

  const supabase = createServerClient<Database>(url, clave, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(nuevas, extra) {
        // En la petición, para que la página vea ya la sesión nueva.
        for (const { name, value } of nuevas) request.cookies.set(name, value);
        cookies.push(...nuevas);
        Object.assign(cabeceras, extra);
      },
    },
  });

  const { data } = await supabase.auth.getClaims();

  function aplicarCambios(respuesta: NextResponse) {
    for (const { name, value, options } of cookies) respuesta.cookies.set(name, value, options);
    for (const [nombre, valor] of Object.entries(cabeceras)) respuesta.headers.set(nombre, valor);
    return respuesta;
  }

  return { haySesion: Boolean(data?.claims), aplicarCambios };
}
