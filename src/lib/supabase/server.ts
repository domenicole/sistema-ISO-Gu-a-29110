import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { cache } from "react";
import type { Database } from "./database.types";
import { configPublica } from "./env";

/**
 * Cliente con la sesión del usuario: respeta las políticas RLS.
 * `cache` entrega el mismo durante un renderizado; es el que usan los repositorios.
 */
export const crearClienteServidor = cache(async () => {
  const almacen = await cookies();
  const { url, clave } = configPublica();

  return createServerClient<Database>(url, clave, {
    cookies: {
      getAll: () => almacen.getAll(),
      setAll(nuevas) {
        try {
          for (const { name, value, options } of nuevas) almacen.set(name, value, options);
        } catch {
          // Un Server Component no puede escribir cookies; la sesión la refresca src/proxy.ts (DOM-03).
        }
      },
    },
  });
});
