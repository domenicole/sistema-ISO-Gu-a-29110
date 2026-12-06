// Contenido de las normas (M1, M2): formato de los JSON de content/ (CONTEXTO, sección 9)
// y tipos que entrega src/services/contenido.ts. Lógica pura: sin framework ni base de datos.
import { z } from "zod";

// Mensajes de validación de Zod en español (afecta a todo el proyecto, que está en español).
z.config(z.locales.es());

/** Mismo patrón que la restricción de normas.slug en la base: «29110-5-1-2». */
export const PATRON_SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
/** Mínimo de ítems por norma (reglas de contenido, sección 9). */
export const MINIMO_ITEMS = 5;

const texto = z.string().trim().min(1, "No puede estar vacío");
const enlace = z.string().regex(/^https?:\/\/\S+$/i, "Debe ser un enlace http(s)");
const orden = z.number("Debe ser un número entero").int("Debe ser un número entero").min(0);

export const esquemaFuente = z.strictObject({
  cita: texto,
  url: enlace.optional(),
});

export const esquemaItem = z.strictObject({
  codigo: texto,
  enunciado: texto,
  productoEsperado: z.string().default(""),
  rolResponsable: z.string().default(""),
  orden,
});

/** Datos propios de un apartado, sin sus ítems (formulario de administración). */
export const camposApartado = z.strictObject({
  codigo: texto,
  nombre: texto,
  proceso: z.string().default(""),
  actividad: z.string().default(""),
  orden,
});

export const esquemaApartado = camposApartado.extend({ items: z.array(esquemaItem) });

/** Total de ítems de una norma (sumando sus apartados). */
export function contarItems(norma: { apartados: { items: unknown[] }[] }): number {
  return norma.apartados.reduce((suma, apartado) => suma + apartado.items.length, 0);
}

/** Valores que aparecen más de una vez (la base exige códigos únicos). */
export function repetidos(codigos: string[]): string[] {
  const vistos = new Set<string>();
  const dobles = new Set<string>();
  for (const codigo of codigos) (vistos.has(codigo) ? dobles : vistos).add(codigo);
  return [...dobles];
}

/** Datos propios de una norma, sin sus apartados (formulario de administración). */
export const camposNorma = z.strictObject({
  codigo: texto,
  slug: z.string().regex(PATRON_SLUG, "Solo minúsculas, números y guiones, p. ej. 29110-5-1-2"),
  titulo: texto,
  edicion: texto,
  tipo: texto,
  proposito: texto,
  introduccion: texto,
  audiencia: texto,
  perfiles: z.array(texto),
  contenidoPrincipal: z.array(texto).min(1, "Indica al menos un elemento"),
  normasVinculadas: z.array(z.string().regex(PATRON_SLUG, "Debe ser el slug de otra norma")),
  fuentes: z.array(esquemaFuente).min(1, "Cita al menos una fuente"),
  // null mientras el enlace no se haya verificado: la ficha lo muestra como pendiente.
  enlaceOficial: enlace.nullable(),
  tipoAcceso: z.enum(["gratuito", "pago", "institucional"]).nullable(),
  enlaceVerificadoEl: z.iso.date("Fecha en formato AAAA-MM-DD").nullable(),
  orden,
});

export const esquemaNorma = camposNorma
  .extend({ apartados: z.array(esquemaApartado).min(1, "Indica al menos un apartado") })
  .superRefine((norma, ctx) => {
    const total = contarItems(norma);
    if (total < MINIMO_ITEMS) {
      ctx.addIssue({
        code: "custom",
        path: ["apartados"],
        message: `Tiene ${total} ítems; el mínimo por norma es ${MINIMO_ITEMS}`,
      });
    }
    for (const codigo of repetidos(norma.apartados.map((apartado) => apartado.codigo))) {
      ctx.addIssue({ code: "custom", path: ["apartados"], message: `Código de apartado repetido: ${codigo}` });
    }
    norma.apartados.forEach((apartado, i) => {
      for (const codigo of repetidos(apartado.items.map((item) => item.codigo))) {
        ctx.addIssue({
          code: "custom",
          path: ["apartados", i, "items"],
          message: `Código de ítem repetido: ${codigo}`,
        });
      }
    });
  });

export const esquemaFamilia = z.strictObject({
  codigo: texto,
  nombre: texto,
  descripcion: texto,
});

export type FuenteContenido = z.infer<typeof esquemaFuente>;
export type NormaContenido = z.infer<typeof esquemaNorma>;
export type ApartadoContenido = z.infer<typeof esquemaApartado>;
export type FamiliaContenido = z.infer<typeof esquemaFamilia>;

export type ResultadoValidacion<T> = { ok: true; datos: T } | { ok: false; errores: string[] };

/** «apartados[0].items[2].enunciado» a partir de la ruta de Zod. */
function rutaCampo(ruta: PropertyKey[]): string {
  return ruta
    .map((parte, i) => (typeof parte === "number" ? `[${parte}]` : `${i === 0 ? "" : "."}${String(parte)}`))
    .join("");
}

/**
 * Valida datos contra un esquema y devuelve un mensaje por problema con el
 * archivo y el campo, p. ej. «29110-4-1.json › apartados[0].items[1].codigo: No puede estar vacío».
 */
export function validar<T>(esquema: z.ZodType<T>, datos: unknown, archivo: string): ResultadoValidacion<T> {
  const resultado = esquema.safeParse(datos);
  if (resultado.success) return { ok: true, datos: resultado.data };
  return {
    ok: false,
    errores: resultado.error.issues.map((issue) => {
      const campo = rutaCampo(issue.path);
      return `${archivo} › ${campo || "(raíz)"}: ${issue.message}`;
    }),
  };
}

// Tipos que entrega el servicio de contenido (contrato de CONTEXTO, sección 8) ----------

export interface Familia {
  id: string;
  codigo: string;
  nombre: string;
  descripcion: string;
}

export interface Norma {
  id: string;
  familiaId: string;
  codigo: string;
  slug: string;
  titulo: string;
  edicion: string;
  tipo: string;
  proposito: string;
  introduccion: string;
  audiencia: string;
  perfiles: string[];
  contenidoPrincipal: string[];
  normasVinculadas: string[];
  fuentes: FuenteContenido[];
  enlaceOficial: string | null;
  tipoAcceso: "gratuito" | "pago" | "institucional" | null;
  enlaceVerificadoEl: string | null;
  orden: number;
}

export interface Item {
  id: string;
  codigo: string;
  enunciado: string;
  productoEsperado: string;
  rolResponsable: string;
  orden: number;
}

export interface Apartado {
  id: string;
  codigo: string;
  nombre: string;
  proceso: string;
  actividad: string;
  orden: number;
  items: Item[];
}

export interface NormaConApartados extends Norma {
  apartados: Apartado[];
}

/** Orden de presentación: por `orden` y, si empatan, por código. */
export function porOrden<T extends { orden: number; codigo: string }>(a: T, b: T): number {
  return a.orden - b.orden || a.codigo.localeCompare(b.codigo, "es", { numeric: true });
}

/** Fuentes leídas de la columna jsonb; descarta lo que no tenga el formato esperado. */
export function leerFuentes(valor: unknown): FuenteContenido[] {
  const resultado = z.array(esquemaFuente).safeParse(valor);
  return resultado.success ? resultado.data : [];
}
