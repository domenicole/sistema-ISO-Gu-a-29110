// Clientes para las pruebas de integración. Solo contra Supabase LOCAL con los datos
// de desarrollo (supabase/seed.sql): si no está, las pruebas se omiten.
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const publica = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
const secreta = process.env.SUPABASE_SECRET_KEY ?? "";

export const hayLocal = url.startsWith("http://127.0.0.1") && publica !== "" && secreta !== "";

export const CLAVE = "Local-29110";
export const ADMIN_SEED = "00000000-0000-4000-a000-000000000001";
export const ORGANIZACION_SEED = "50000000-0000-4000-a000-000000000001";

const crear = (clave: string) =>
  createClient<Database>(url, clave, { auth: { persistSession: false, autoRefreshToken: false } });

export const clienteAnonimo = () => crear(publica);

/** Se salta RLS: solo para preparar y comprobar datos. */
export const clienteServicio = () => crear(secreta);

/** Las pruebas que quitan el rol exigen que el único administrador activo sea el del seed. */
export async function administradoresActivos() {
  const { data, error } = await clienteServicio()
    .from("usuarios")
    .select("id")
    .eq("rol", "administrador")
    .eq("activo", true);
  if (error) throw error;
  return data.map((cuenta) => cuenta.id);
}

/** Por si una regla fallara: la cuenta de desarrollo vuelve a su estado. */
export async function restaurarAdmin() {
  await clienteServicio()
    .from("usuarios")
    .update({ rol: "administrador", activo: true })
    .eq("id", ADMIN_SEED);
}

/** Borra las cuentas de prueba que existan con esos correos. */
export async function borrarCuentas(...correos: string[]) {
  const servicio = clienteServicio();
  const { data } = await servicio.from("usuarios").select("id").in("correo", correos);
  for (const { id } of data ?? []) await servicio.auth.admin.deleteUser(id);
}

export async function clienteDe(correo: string) {
  const cliente = clienteAnonimo();
  const { error } = await cliente.auth.signInWithPassword({ email: correo, password: CLAVE });
  if (error) throw new Error(`No se pudo entrar como ${correo}: ${error.message}`);
  return cliente;
}
