// Revisión de los enlaces de content/ (JEA-08, M3): el enlace oficial y las URL de las
// fuentes de cada norma. La ejecuta scripts/verificar-enlaces.ts y la prueba
// tests/unit/enlaces.test.ts. Muchos sitios de normas (iso.org, por ejemplo) rechazan
// a los programas: esos enlaces se abren a mano y la fecha queda en `enlaceVerificadoEl`.
import type { FamiliaLeida } from "./contenido";

export interface UsoEnlace {
  norma: string;
  campo: "enlace oficial" | "fuente";
}

export interface EnlaceContenido {
  url: string;
  usos: UsoEnlace[];
  /** Fecha en que alguien abrió a mano el enlace oficial (null si no se usa como oficial). */
  verificadoEl: string | null;
}

export interface EnlacesRecolectados {
  enlaces: EnlaceContenido[];
  /** Normas cuyo enlace oficial todavía es null. */
  sinEnlaceOficial: string[];
}

/** Junta los enlaces de todas las normas; una URL repetida se revisa una sola vez. */
export function recolectarEnlaces(familias: FamiliaLeida[]): EnlacesRecolectados {
  const porUrl = new Map<string, EnlaceContenido>();
  const sinEnlaceOficial: string[] = [];
  const agregar = (url: string, uso: UsoEnlace, verificadoEl: string | null) => {
    const enlace = porUrl.get(url) ?? { url, usos: [], verificadoEl: null };
    enlace.usos.push(uso);
    enlace.verificadoEl ??= verificadoEl;
    porUrl.set(url, enlace);
  };

  for (const { normas } of familias) {
    for (const norma of normas) {
      if (norma.enlaceOficial) {
        agregar(norma.enlaceOficial, { norma: norma.slug, campo: "enlace oficial" }, norma.enlaceVerificadoEl);
      } else {
        sinEnlaceOficial.push(norma.slug);
      }
      for (const fuente of norma.fuentes) {
        if (fuente.url) agregar(fuente.url, { norma: norma.slug, campo: "fuente" }, null);
      }
    }
  }
  return { enlaces: [...porUrl.values()], sinEnlaceOficial };
}

export type EstadoRespuesta = "responde" | "bloqueado" | "roto" | "error";

/** 401, 403, 429 y 999 son las respuestas habituales de un sitio que rechaza a los robots. */
const BLOQUEO = new Set([401, 403, 429, 999]);

export function clasificarRespuesta(codigo: number): EstadoRespuesta {
  if (codigo >= 200 && codigo < 400) return "responde";
  if (BLOQUEO.has(codigo)) return "bloqueado";
  if (codigo === 404 || codigo === 410) return "roto";
  return "error";
}

export interface Revision {
  estado: EstadoRespuesta | "sin-respuesta";
  detalle: string;
}

type Pedir = (url: string, opciones: RequestInit) => Promise<Response>;

/** Pide la página (GET y redirecciones) sin descargar el cuerpo completo. */
export async function revisarEnlace(url: string, pedir: Pedir = fetch, tiempoMaximo = 15_000): Promise<Revision> {
  try {
    const respuesta = await pedir(url, {
      method: "GET",
      redirect: "follow",
      signal: AbortSignal.timeout(tiempoMaximo),
      headers: { "user-agent": "Mozilla/5.0 (compatible; verificador-enlaces-iso-guia-29110)" },
    });
    await respuesta.body?.cancel();
    return { estado: clasificarRespuesta(respuesta.status), detalle: `HTTP ${respuesta.status}` };
  } catch (error) {
    const motivo = error instanceof Error && error.name === "TimeoutError" ? "tiempo agotado" : "sin conexión";
    return { estado: "sin-respuesta", detalle: motivo };
  }
}

export type Dictamen = "correcto" | "abrir a mano" | "fallo";

/**
 * Resultado de un enlace para el informe. Un enlace oficial que bloquea a los robots
 * es correcto si alguien lo abrió a mano (tiene fecha); una fuente bloqueada solo
 * se avisa, porque la ficha no la presenta como acceso al documento.
 */
export function dictaminar(enlace: EnlaceContenido, revision: Revision): { dictamen: Dictamen; nota: string } {
  if (revision.estado === "responde") return { dictamen: "correcto", nota: revision.detalle };
  if (revision.estado === "bloqueado") {
    if (enlace.verificadoEl) {
      return { dictamen: "correcto", nota: `${revision.detalle}: rechaza robots; verificado a mano el ${enlace.verificadoEl}` };
    }
    return { dictamen: "abrir a mano", nota: `${revision.detalle}: rechaza robots; ábrelo en el navegador` };
  }
  return { dictamen: "fallo", nota: revision.detalle };
}

export interface FilaInforme {
  enlace: EnlaceContenido;
  dictamen: Dictamen;
  nota: string;
}

/** El enlace queda pendiente si es oficial; para una fuente, «abrir a mano» es solo un aviso. */
export function esPendiente(fila: FilaInforme): boolean {
  if (fila.dictamen === "fallo") return true;
  return fila.dictamen === "abrir a mano" && fila.enlace.usos.some((uso) => uso.campo === "enlace oficial");
}

const ICONO: Record<Dictamen, string> = { correcto: "✅", "abrir a mano": "⚠️", fallo: "❌" };

/** Informe en Markdown: sirve en la terminal y se puede guardar como evidencia. */
export function informeMarkdown(filas: FilaInforme[], sinEnlaceOficial: string[], fecha: string): string {
  const usos = (enlace: EnlaceContenido) =>
    enlace.usos.map((uso) => `${uso.norma} (${uso.campo})`).join(", ");
  const lineas = [
    `# Verificación de enlaces de content/ (${fecha})`,
    "",
    "| Resultado | Enlace | Usado en | Detalle |",
    "|---|---|---|---|",
    ...filas.map((f) => `| ${ICONO[f.dictamen]} ${f.dictamen} | ${f.enlace.url} | ${usos(f.enlace)} | ${f.nota} |`),
  ];
  if (sinEnlaceOficial.length > 0) {
    lineas.push("", `Sin enlace oficial todavía: ${sinEnlaceOficial.join(", ")}.`);
  }
  const pendientes = filas.filter(esPendiente).length + sinEnlaceOficial.length;
  const conteo = (d: Dictamen) => filas.filter((f) => f.dictamen === d).length;
  lineas.push(
    "",
    `${filas.length} enlaces: ${conteo("correcto")} correctos, ${conteo("abrir a mano")} para abrir a mano, ${conteo("fallo")} con fallo. Pendientes: ${pendientes}.`,
  );
  return lineas.join("\n");
}
