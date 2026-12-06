// Administración de cuentas (M7, RF-15). Cada función exige el rol administrador:
// crear cuentas usa la clave secreta, que se salta los permisos de la base.
import { z } from "zod";
import * as usuarios from "@/repositories/usuarios";
import { requireRol, ROLES, type UsuarioSesion } from "@/services/auth";

export type Cuenta = UsuarioSesion & { activo: boolean };

const nuevaCuenta = z.object({
  nombre: z
    .string()
    .trim()
    .min(1, "Escribe el nombre.")
    .max(100, "El nombre admite hasta 100 caracteres."),
  correo: z.string().trim().toLowerCase().pipe(z.email("Escribe un correo válido.")),
  clave: z
    .string()
    .min(8, "La contraseña necesita al menos 8 caracteres.")
    .max(72, "La contraseña admite hasta 72 caracteres."),
  rol: z.enum(ROLES, "Elige un rol."),
});

// Se cambia una sola cosa a la vez: el rol o el estado.
const cambio = z.union([
  z.strictObject({ id: z.uuid(), rol: z.enum(ROLES) }),
  z.strictObject({ id: z.uuid(), activo: z.boolean() }),
]);

const FALLOS_AL_CAMBIAR = {
  ultimo_administrador:
    "Debe quedar al menos un administrador activo. Antes asigna ese rol a otra cuenta.",
  no_encontrado: "No se encontró la cuenta. Actualiza la página.",
  servicio: "No se pudo guardar. Inténtalo de nuevo.",
};

export async function listarCuentas(): Promise<Cuenta[]> {
  await requireRol("administrador");
  return (await usuarios.listarPerfiles()) as Cuenta[];
}

/** Devuelve null si se creó, o el mensaje que debe ver la persona. */
export async function crearCuenta(datos: unknown): Promise<string | null> {
  await requireRol("administrador");
  const validos = nuevaCuenta.safeParse(datos);
  if (!validos.success) return validos.error.issues[0].message;

  const { rol, ...cuenta } = validos.data;
  const creada = await usuarios.crearCuenta(cuenta);
  if ("fallo" in creada) {
    return creada.fallo === "correo_repetido"
      ? "Ya existe una cuenta con ese correo."
      : "No se pudo crear la cuenta. Inténtalo de nuevo.";
  }

  const fallo = await usuarios.cambiarPerfil(creada.id, { rol });
  return fallo
    ? "La cuenta se creó como consultor, pero no se pudo asignar el rol. Cámbialo en la lista."
    : null;
}

/** Cambia el rol o activa/desactiva. Devuelve null si guardó, o el mensaje de error. */
export async function cambiarCuenta(datos: unknown): Promise<string | null> {
  await requireRol("administrador");
  const validos = cambio.safeParse(datos);
  if (!validos.success) return "Los datos enviados no son válidos.";

  const { id, ...cambios } = validos.data;
  const fallo = await usuarios.cambiarPerfil(id, cambios);
  return fallo ? FALLOS_AL_CAMBIAR[fallo] : null;
}
