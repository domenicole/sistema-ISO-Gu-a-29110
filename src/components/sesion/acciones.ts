"use server";

import { redirect } from "next/navigation";
import { cerrarSesion, iniciarSesion } from "@/services/auth";

export interface EstadoLogin {
  mensaje?: string;
  correo?: string;
}

export async function accionIniciarSesion(_previo: EstadoLogin, datos: FormData): Promise<EstadoLogin> {
  const correo = String(datos.get("correo") ?? "");
  const mensaje = await iniciarSesion({ correo, clave: datos.get("clave") });
  if (mensaje) return { mensaje, correo };
  redirect("/");
}

export async function accionCerrarSesion(): Promise<void> {
  await cerrarSesion();
  redirect("/login");
}
