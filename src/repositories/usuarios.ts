// Acceso a datos de sesión y perfiles. Solo lo usan los servicios.
import { isAuthApiError } from "@supabase/supabase-js";
import { crearClienteAdmin } from "@/lib/supabase/admin";
import { crearClienteServidor } from "@/lib/supabase/server";

const COLUMNAS_PERFIL = "id, nombre, correo, rol, activo";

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
    .select(COLUMNAS_PERFIL)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`No se pudo leer el perfil: ${error.message}`);
  return data;
}

export async function listarPerfiles() {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from("usuarios").select(COLUMNAS_PERFIL).order("nombre");
  if (error) throw new Error(`No se pudieron leer las cuentas: ${error.message}`);
  return data;
}

/** Con la sesión de quien lo pide: la base solo deja a un administrador. null si guardó. */
export async function cambiarPerfil(id: string, cambios: { rol: string } | { activo: boolean }) {
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from("usuarios").update(cambios).eq("id", id).select("id");
  // 23514: lo rechaza el disparador que protege al último administrador.
  if (error) return error.code === "23514" ? "ultimo_administrador" : "servicio";
  // Sin permiso o con un id que no existe no hay error: no cambia ninguna fila.
  return data.length === 1 ? null : "no_encontrado";
}

/** Crea la cuenta en Auth (clave secreta). La base le crea el perfil como consultor. */
export async function crearCuenta(cuenta: { nombre: string; correo: string; clave: string }) {
  const { data, error } = await crearClienteAdmin().auth.admin.createUser({
    email: cuenta.correo,
    password: cuenta.clave,
    email_confirm: true,
    user_metadata: { nombre: cuenta.nombre },
  });
  if (!error) return { id: data.user.id } as const;
  const repetido = isAuthApiError(error) && error.code === "email_exists";
  return { fallo: repetido ? "correo_repetido" : "servicio" } as const;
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
