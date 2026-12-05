import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { configPublica, requerida } from "./env";

/**
 * Cliente con la clave secreta: IGNORA las políticas RLS.
 * Solo para administrar usuarios, y siempre después de comprobar el rol.
 * Los programas de scripts/ también pueden usarlo si se ejecutan así:
 * `tsx --conditions=react-server --env-file=.env.local scripts/<programa>.ts`
 */
export function crearClienteAdmin() {
  const clave = requerida("SUPABASE_SECRET_KEY", process.env.SUPABASE_SECRET_KEY);

  return createClient<Database>(configPublica().url, clave, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
