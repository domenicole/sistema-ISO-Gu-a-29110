// Reglas de los archivos de evidencia (RF-08). Repiten las del bucket privado
// `evidencias` (supabase/migrations/…_bucket_evidencias.sql) para avisar antes de subir.
// Lógica pura: la usan el servicio y el formulario del navegador.

export const MAXIMO_BYTES = 5 * 1024 * 1024;

/**
 * Tipo de contenido por extensión. Se decide por la extensión y no por lo que diga el
 * navegador: Windows, por ejemplo, informa los .csv como «application/vnd.ms-excel».
 */
const TIPOS: Record<string, string> = {
  pdf: "application/pdf",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  txt: "text/plain",
  csv: "text/csv",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
};

/** Para el atributo `accept` del campo de archivo. */
export const EXTENSIONES_ACEPTADAS = Object.keys(TIPOS).map((extension) => `.${extension}`).join(",");

export function tipoDeArchivo(nombre: string): string | null {
  const extension = nombre.toLowerCase().split(".").pop() ?? "";
  return nombre.includes(".") ? (TIPOS[extension] ?? null) : null;
}

/** Mensaje si el archivo no se puede subir, o null si cumple tipo y tamaño. */
export function problemaDelArchivo(nombre: string, bytes: number): string | null {
  if (bytes <= 0) return "Elige un archivo que no esté vacío.";
  if (!tipoDeArchivo(nombre)) {
    return "Tipo de archivo no permitido. Usa PDF, PNG, JPG, WEBP, TXT, CSV, DOCX, XLSX o PPTX.";
  }
  if (bytes > MAXIMO_BYTES) {
    return `El archivo pesa ${(bytes / 1024 / 1024).toFixed(1).replace(".", ",")} MB; el máximo es 5 MB.`;
  }
  return null;
}

/** «Acta de reunión (v2).PDF» → «Acta-de-reunion-v2.PDF»: sin tildes ni espacios para la ruta. */
export function nombreSeguro(nombre: string): string {
  const limpio = nombre
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^A-Za-z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^[-.]+|-+(?=\.)|-+$/g, "");
  return limpio.slice(-80) || "archivo";
}

const PREFIJO_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}-/;

/** Nombre para mostrar de un archivo guardado como «<respuesta>/<uuid>-<nombre>». */
export function nombreDeRuta(ruta: string): string {
  return (ruta.split("/").pop() ?? ruta).replace(PREFIJO_ID, "");
}
