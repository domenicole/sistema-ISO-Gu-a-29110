"use server";

import { refresh } from "next/cache";
import { cambiarCuenta, crearCuenta } from "@/services/usuarios";

export interface EstadoNuevaCuenta {
  error?: string;
  creada?: string;
  /** Lo escrito (sin la contraseña), para no perderlo si hay un error. */
  valores?: { nombre: string; correo: string; rol: string };
}

export interface EstadoCambio {
  mensaje?: string;
}

export async function accionCrearCuenta(
  _previo: EstadoNuevaCuenta,
  datos: FormData,
): Promise<EstadoNuevaCuenta> {
  const texto = (campo: string) => String(datos.get(campo) ?? "");
  const valores = { nombre: texto("nombre"), correo: texto("correo"), rol: texto("rol") };
  const error = await crearCuenta({ ...valores, clave: texto("clave") });
  // También con error: la cuenta pudo crearse sin que se asignara el rol.
  refresh();
  return error ? { error, valores } : { creada: valores.correo };
}

export async function accionCambiarCuenta(
  _previo: EstadoCambio,
  datos: FormData,
): Promise<EstadoCambio> {
  const id = datos.get("id");
  const rol = datos.get("rol");
  const mensaje = await cambiarCuenta(
    rol === null ? { id, activo: datos.get("activo") === "true" } : { id, rol },
  );
  refresh();
  return mensaje ? { mensaje } : {};
}
