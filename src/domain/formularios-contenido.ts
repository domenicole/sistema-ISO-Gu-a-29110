// Formularios de administración de contenido (M7, RF-15). Convierten los textos de un
// formulario a los mismos datos que valida el importador: una norma creada a mano cumple
// las mismas reglas que un JSON de content/. Lógica pura: sin framework ni base de datos.
import { z } from "zod";
import { ancla } from "./biblioteca";
import {
  camposApartado,
  camposNorma,
  esquemaFamilia,
  esquemaItem,
  type FuenteContenido,
  type ResultadoValidacion,
} from "./contenido";

/** Un elemento por línea, sin líneas vacías. */
export function porLineas(texto: string): string[] {
  return texto
    .split("\n")
    .map((linea) => linea.trim())
    .filter(Boolean);
}

/** Elementos separados por comas, sin vacíos. */
export function porComas(texto: string): string[] {
  return texto
    .split(",")
    .map((parte) => parte.trim())
    .filter(Boolean);
}

/** Una fuente por línea: «Cita» o «Cita | https://enlace». */
export function fuentesDesdeTexto(texto: string): FuenteContenido[] {
  return porLineas(texto).map((linea) => {
    const corte = linea.lastIndexOf("|");
    if (corte === -1) return { cita: linea };
    const cita = linea.slice(0, corte).trim();
    const url = linea.slice(corte + 1).trim();
    return url ? { cita, url } : { cita };
  });
}

/** Inverso de fuentesDesdeTexto, para rellenar el formulario al editar. */
export function fuentesATexto(fuentes: FuenteContenido[]): string {
  return fuentes.map(({ cita, url }) => (url ? `${cita} | ${url}` : cita)).join("\n");
}

// Un campo que no llega en el formulario se toma como vacío.
const campo = z.string().default("");
const opcional = campo.transform((valor) => valor.trim() || null);
// Un texto que no es número queda en NaN y lo rechaza el esquema con su mensaje; así
// se informan a la vez los problemas de los demás campos.
const entero = campo.transform((valor) => (valor.trim() === "" ? 0 : Number(valor)));

export const formularioFamilia = z
  .object({ codigo: campo, nombre: campo, descripcion: campo })
  .pipe(esquemaFamilia);

export const formularioNorma = z
  .object({
    codigo: campo,
    slug: campo,
    titulo: campo,
    edicion: campo,
    tipo: campo,
    proposito: campo,
    introduccion: campo,
    audiencia: campo,
    perfiles: campo.transform(porComas),
    contenidoPrincipal: campo.transform(porLineas),
    normasVinculadas: z.array(z.string()).default([]),
    fuentes: campo.transform(fuentesDesdeTexto),
    enlaceOficial: opcional,
    tipoAcceso: opcional,
    enlaceVerificadoEl: opcional,
    orden: entero,
  })
  // Sin slug se genera del código: «ISO/IEC 25010:2023» → «iso-iec-25010-2023».
  .transform((norma) => ({ ...norma, slug: norma.slug.trim() || ancla(norma.codigo) }))
  .pipe(camposNorma);

export const formularioApartado = z
  .object({ codigo: campo, nombre: campo, proceso: campo, actividad: campo, orden: entero })
  // required(): el formulario siempre envía texto; así los tipos encajan con los valores por defecto.
  .pipe(camposApartado.required());

export const formularioItem = z
  .object({ codigo: campo, enunciado: campo, productoEsperado: campo, rolResponsable: campo, orden: entero })
  .pipe(esquemaItem.required());

export type FamiliaFormulario = z.output<typeof formularioFamilia>;
export type NormaFormulario = z.output<typeof formularioNorma>;
export type ApartadoFormulario = z.output<typeof formularioApartado>;
export type ItemFormulario = z.output<typeof formularioItem>;

/** Nombre visible de cada campo, para que el mensaje diga dónde está el problema. */
const ETIQUETAS: Record<string, string> = {
  codigo: "Código",
  slug: "Slug",
  nombre: "Nombre",
  descripcion: "Descripción",
  titulo: "Título",
  edicion: "Edición",
  tipo: "Tipo",
  proposito: "Propósito",
  introduccion: "Introducción",
  audiencia: "Audiencia",
  perfiles: "Perfiles",
  contenidoPrincipal: "Contenido principal",
  normasVinculadas: "Normas vinculadas",
  fuentes: "Fuentes",
  enlaceOficial: "Enlace oficial",
  tipoAcceso: "Tipo de acceso",
  enlaceVerificadoEl: "Verificado el",
  orden: "Orden",
  proceso: "Proceso",
  actividad: "Actividad",
  enunciado: "Enunciado",
  productoEsperado: "Producto esperado",
  rolResponsable: "Rol responsable",
};

/**
 * Valida un formulario y devuelve un mensaje por problema con el nombre del campo,
 * p. ej. «Fuentes, línea 2: Debe ser un enlace http(s)».
 */
export function validarFormulario<T>(esquema: z.ZodType<T>, datos: unknown): ResultadoValidacion<T> {
  const resultado = esquema.safeParse(datos);
  if (resultado.success) return { ok: true, datos: resultado.data };
  return {
    ok: false,
    errores: resultado.error.issues.map(({ path, message }) => {
      const [nombre, linea] = path;
      const etiqueta = ETIQUETAS[String(nombre)] ?? String(nombre ?? "Formulario");
      return `${etiqueta}${typeof linea === "number" ? `, línea ${linea + 1}` : ""}: ${message}`;
    }),
  };
}
