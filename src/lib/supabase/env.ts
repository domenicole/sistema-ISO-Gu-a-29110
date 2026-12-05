/** Lee las variables de Supabase y avisa con claridad si falta alguna. */
export function requerida(nombre: string, valor: string | undefined): string {
  if (!valor) {
    throw new Error(`Falta la variable ${nombre}. Copia .env.example a .env.local y complétala.`);
  }
  return valor;
}

export function configPublica() {
  // Acceso literal a process.env: Next solo sustituye así las variables NEXT_PUBLIC_.
  return {
    url: requerida("NEXT_PUBLIC_SUPABASE_URL", process.env.NEXT_PUBLIC_SUPABASE_URL),
    clave: requerida(
      "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    ),
  };
}
