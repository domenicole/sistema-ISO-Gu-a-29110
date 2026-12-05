// Lectura y validación de content/<familia>/*.json (CONTEXTO, sección 9).
// La usan el importador y tests/unit/contenido.test.ts, que valida todos los archivos en el CI.
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import {
  esquemaFamilia,
  esquemaNorma,
  repetidos,
  validar,
  type FamiliaContenido,
  type NormaContenido,
} from "../src/domain/contenido";

// Relativa a la raíz del repositorio, desde donde corren npm run y Vitest.
export const CARPETA_CONTENIDO = path.resolve("content");

export interface FamiliaLeida {
  carpeta: string;
  familia: FamiliaContenido;
  normas: NormaContenido[];
}

export interface ContenidoLeido {
  familias: FamiliaLeida[];
  /** Impiden importar: formato inválido, slugs o códigos repetidos. */
  errores: string[];
  /** Se informan pero no impiden importar (p. ej. una norma vinculada que aún no existe). */
  avisos: string[];
}

async function leerJson(ruta: string, nombre: string): Promise<{ ok: true; datos: unknown } | { ok: false; error: string }> {
  try {
    return { ok: true, datos: JSON.parse(await readFile(ruta, "utf8")) };
  } catch (error) {
    return { ok: false, error: `${nombre} › JSON inválido: ${(error as Error).message}` };
  }
}

/** Lee todas las familias de `carpeta`: cada subcarpeta con familia.json y un JSON por norma. */
export async function leerContenido(carpeta = CARPETA_CONTENIDO): Promise<ContenidoLeido> {
  const resultado: ContenidoLeido = { familias: [], errores: [], avisos: [] };
  const subcarpetas = (await readdir(carpeta, { withFileTypes: true }))
    .filter((entrada) => entrada.isDirectory())
    .map((entrada) => entrada.name)
    .sort();

  for (const sub of subcarpetas) {
    const archivos = (await readdir(path.join(carpeta, sub))).filter((a) => a.endsWith(".json")).sort();
    if (!archivos.includes("familia.json")) {
      resultado.errores.push(`${sub}/familia.json › falta el archivo de la familia`);
      continue;
    }

    const leida: Partial<FamiliaLeida> & { normas: NormaContenido[] } = { carpeta: sub, normas: [] };
    for (const archivo of archivos) {
      const nombre = `${sub}/${archivo}`;
      const json = await leerJson(path.join(carpeta, sub, archivo), nombre);
      if (!json.ok) {
        resultado.errores.push(json.error);
        continue;
      }
      if (archivo === "familia.json") {
        const familia = validar(esquemaFamilia, json.datos, nombre);
        if (familia.ok) leida.familia = familia.datos;
        else resultado.errores.push(...familia.errores);
        continue;
      }
      const norma = validar(esquemaNorma, json.datos, nombre);
      if (!norma.ok) {
        resultado.errores.push(...norma.errores);
      } else if (`${norma.datos.slug}.json` !== archivo) {
        resultado.errores.push(`${nombre} › slug: debe coincidir con el nombre del archivo («${norma.datos.slug}.json»)`);
      } else {
        leida.normas.push(norma.datos);
      }
    }
    if (leida.familia) resultado.familias.push(leida as FamiliaLeida);
  }

  revisarConjunto(resultado);
  return resultado;
}

/** Reglas entre archivos: códigos únicos en toda la base y normas vinculadas existentes. */
function revisarConjunto(resultado: ContenidoLeido) {
  const normas = resultado.familias.flatMap((f) => f.normas.map((norma) => ({ carpeta: f.carpeta, norma })));
  const familiasDobles = new Set(repetidos(resultado.familias.map((f) => f.familia.codigo)));
  for (const f of resultado.familias) {
    if (familiasDobles.has(f.familia.codigo)) {
      resultado.errores.push(`${f.carpeta}/familia.json › codigo: «${f.familia.codigo}» está en otra familia`);
    }
  }

  const codigosDobles = new Set(repetidos(normas.map(({ norma }) => norma.codigo)));
  const slugsDobles = new Set(repetidos(normas.map(({ norma }) => norma.slug)));
  const slugs = new Set(normas.map(({ norma }) => norma.slug));
  for (const { carpeta, norma } of normas) {
    const nombre = `${carpeta}/${norma.slug}.json`;
    if (codigosDobles.has(norma.codigo)) {
      resultado.errores.push(`${nombre} › codigo: «${norma.codigo}» está en otra norma`);
    }
    if (slugsDobles.has(norma.slug)) {
      resultado.errores.push(`${nombre} › slug: «${norma.slug}» está en otra familia`);
    }
    for (const vinculada of norma.normasVinculadas) {
      if (!slugs.has(vinculada)) {
        resultado.avisos.push(`${nombre} › normasVinculadas: «${vinculada}» todavía no tiene archivo`);
      }
    }
  }
}
