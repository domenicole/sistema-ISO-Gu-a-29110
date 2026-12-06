// Autenticación y roles (RNF-03). Contrato: docs/CONTEXTO.md, sección 8.
import { redirect } from "next/navigation";
import { cache } from "react";
import { z } from "zod";
import * as usuarios from "@/repositories/usuarios";

export const ROLES = ["administrador", "evaluador", "consultor"] as const;
export type Rol = (typeof ROLES)[number];
export interface UsuarioSesion {
  id: string;
  nombre: string;
  correo: string;
  rol: Rol;
}

const credenciales = z.object({
  correo: z.string().trim().pipe(z.email()),
  clave: z.string().min(1),
});

/** Usuario con sesión y cuenta activa, o null. Se consulta una vez por renderizado. */
export const getUsuarioActual = cache(async (): Promise<UsuarioSesion | null> => {
  const id = await usuarios.idDeLaSesion();
  if (!id) return null;

  const perfil = await usuarios.buscarPerfil(id);
  if (!perfil?.activo) return null;

  const { nombre, correo, rol } = perfil;
  return { id, nombre, correo, rol: rol as Rol };
});

/**
 * Exige sesión y, si se indican, uno de los roles. Sin argumentos vale cualquier rol.
 * Debe llamarse en cada página y Server Action protegida: src/proxy.ts solo filtra.
 */
export async function requireRol(...roles: Rol[]): Promise<UsuarioSesion> {
  const usuario = await getUsuarioActual();
  if (!usuario) redirect("/login");
  if (roles.length > 0 && !roles.includes(usuario.rol)) redirect("/sin-permiso");
  return usuario;
}

/** Devuelve null si entró, o el mensaje que debe ver la persona. */
export async function iniciarSesion(datos: unknown): Promise<string | null> {
  const validos = credenciales.safeParse(datos);
  if (!validos.success) return "Escribe un correo válido y tu contraseña.";

  const resultado = await usuarios.autenticar(validos.data.correo, validos.data.clave);
  if ("fallo" in resultado) {
    return resultado.fallo === "credenciales"
      ? "Correo o contraseña incorrectos."
      : "No se pudo iniciar sesión. Inténtalo de nuevo en unos minutos.";
  }

  const perfil = await usuarios.buscarPerfil(resultado.id);
  if (!perfil?.activo) {
    await usuarios.salir();
    return "Tu cuenta está desactivada. Contacta al administrador.";
  }
  return null;
}

export const cerrarSesion = usuarios.salir;
