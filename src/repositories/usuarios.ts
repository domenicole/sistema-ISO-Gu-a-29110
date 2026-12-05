// Acceso a datos de sesión y perfiles. Solo lo usan los servicios.
import { isAuthApiError } from "@supabase/supabase-js";
import { crearClienteServidor } from "@/lib/supabase/server";

/** Id del usuario de la sesión actual (token verificado), o null. */
export async function idDeLaSesion(): Promise<string | null> {
  const supabase = await crearClienteServidor();
  const { data } = await supabase.auth.getClaims();
  return data?.claims.sub ?? null;
}

export async function buscarPerfil(id: string) {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase
    .from("usuarios")
    .select("id, nombre, correo, rol, activo")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`No se pudo leer el perfil: ${error.message}`);
  return data;
}

export async function autenticar(correo: string, clave: string) {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.auth.signInWithPassword({ email: correo, password: clave });
  if (!error) return { id: data.user.id } as const;
  const credenciales = isAuthApiError(error) && error.code === "invalid_credentials";
  return { fallo: credenciales ? "credenciales" : "servicio" } as const;
}

export async function salir(): Promise<void> {
  const supabase = await crearClienteServidor();
  // "local": cerrar aquí no cierra la sesión de la misma cuenta en otros equipos.
  await supabase.auth.signOut({ scope: "local" });
}
