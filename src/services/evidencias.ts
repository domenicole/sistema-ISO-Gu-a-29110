// Evidencias de las respuestas (RF-08): enlaces http(s) o archivos del bucket privado.
// Todos los roles las consultan; solo administrador y evaluador las agregan o quitan.
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { AVISO_CERRADA } from "@/domain/evaluaciones";
import { MAXIMO_BYTES, nombreSeguro, problemaDelArchivo } from "@/domain/evidencias";
import * as evidencias from "@/repositories/evidencias";
import { requireRol } from "@/services/auth";

export interface Evidencia {
  id: string;
  tipo: "archivo" | "enlace";
  /** URL del enlace, o ruta del archivo dentro del bucket. */
  ruta: string;
  descripcion: string;
}

const descripcion = z.string().trim().max(200, "La descripción admite hasta 200 caracteres.");
const nuevoEnlace = z.object({
  respuestaId: z.uuid("La respuesta no es válida. Actualiza la página."),
  // Solo http(s): un enlace "javascript:" ejecutaría código al abrirlo.
  url: z.string().trim().pipe(z.httpUrl("Escribe un enlace que empiece por http:// o https://.")),
  descripcion,
});

const nuevoArchivo = z.object({
  respuestaId: z.uuid("La respuesta no es válida. Actualiza la página."),
  nombre: z.string().min(1, "Elige un archivo.").max(255, "El nombre del archivo es demasiado largo."),
  bytes: z.number().int().max(MAXIMO_BYTES, "El archivo pesa más de 5 MB."),
});
const archivoSubido = z.object({
  respuestaId: z.uuid("La respuesta no es válida. Actualiza la página."),
  ruta: z.string(),
  descripcion,
});
/** Las rutas que crea `prepararSubida`: «<respuesta>/<uuid>-<nombre seguro>». */
const RUTA_ARCHIVO = /^([0-9a-f-]{36})\/[0-9a-f-]{36}-[A-Za-z0-9._-]+$/;
/** Segundos que dura el enlace para abrir un archivo. */
const SEGUNDOS_DESCARGA = 60;

const FALLOS_AL_CREAR = {
  sin_permiso: "Tu rol no permite agregar evidencias.",
  sin_respuesta: "La respuesta ya no existe. Actualiza la página.",
  cerrada: AVISO_CERRADA,
  servicio: "No se pudo guardar la evidencia. Inténtalo de nuevo.",
};

/** Agrega un enlace como evidencia. Devuelve null si se guardó, o el mensaje. */
export async function agregarEnlace(datos: unknown): Promise<string | null> {
  await requireRol("administrador", "evaluador");
  const validos = nuevoEnlace.safeParse(datos);
  if (!validos.success) return validos.error.issues[0].message;

  const { respuestaId, url, descripcion } = validos.data;
  const fallo = await evidencias.crear({ respuesta_id: respuestaId, tipo: "enlace", ruta: url, descripcion });
  return fallo ? FALLOS_AL_CREAR[fallo] : null;
}

export type Subida = { url: string; ruta: string } | { error: string };

/**
 * Primer paso para subir un archivo (RF-08): comprueba tipo y tamaño y devuelve una
 * URL firmada para que el navegador lo suba directo al bucket privado.
 */
export async function prepararSubida(datos: unknown): Promise<Subida> {
  await requireRol("administrador", "evaluador");
  const validos = nuevoArchivo.safeParse(datos);
  if (!validos.success) return { error: validos.error.issues[0].message };

  const { respuestaId, nombre, bytes } = validos.data;
  const problema = problemaDelArchivo(nombre, bytes);
  if (problema) return { error: problema };

  const ruta = `${respuestaId}/${randomUUID()}-${nombreSeguro(nombre)}`;
  const url = await evidencias.firmarSubida(ruta);
  return url ? { url, ruta } : { error: "Tu rol no permite subir evidencias." };
}

/** Segundo paso: registra el archivo ya subido. Devuelve null si se guardó, o el mensaje. */
export async function registrarArchivo(datos: unknown): Promise<string | null> {
  await requireRol("administrador", "evaluador");
  const validos = archivoSubido.safeParse(datos);
  if (!validos.success) return validos.error.issues[0].message;

  const { respuestaId, ruta, descripcion } = validos.data;
  // Solo rutas creadas por prepararSubida para esta misma respuesta.
  if (RUTA_ARCHIVO.exec(ruta)?.[1] !== respuestaId) return "El archivo no es válido. Vuelve a subirlo.";

  const fallo = await evidencias.crear({ respuesta_id: respuestaId, tipo: "archivo", ruta, descripcion });
  if (!fallo) return null;
  await evidencias.quitarArchivo(ruta);
  return FALLOS_AL_CREAR[fallo];
}

/** A dónde lleva abrir una evidencia: el enlace, o una URL firmada de corta duración. */
export async function urlDeEvidencia(id: unknown): Promise<string | null> {
  await requireRol();
  const valido = z.uuid().safeParse(id);
  if (!valido.success) return null;

  const evidencia = await evidencias.buscar(valido.data);
  if (!evidencia) return null;
  return evidencia.tipo === "enlace" ? evidencia.ruta : evidencias.firmarDescarga(evidencia.ruta, SEGUNDOS_DESCARGA);
}

/** Quita una evidencia. Devuelve null si se quitó, o el mensaje. */
export async function eliminarEvidencia(id: unknown): Promise<string | null> {
  await requireRol("administrador", "evaluador");
  const valido = z.uuid().safeParse(id);
  if (!valido.success) return "No se encontró la evidencia. Actualiza la página.";

  const borrada = await evidencias.eliminar(valido.data);
  if (borrada === "cerrada") return AVISO_CERRADA;
  if (!borrada) return "No se encontró la evidencia. Actualiza la página.";
  if (borrada.tipo === "archivo") await evidencias.quitarArchivo(borrada.ruta);
  return null;
}
