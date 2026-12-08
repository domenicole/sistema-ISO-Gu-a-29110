// Brechas (RF-12): ítems de la última evaluación marcados «No cumple» (NC) o «Cumple
// parcialmente» (P), con su acción de mejora. Lógica pura: sin framework ni base de datos.
import type { Valor } from "./cumplimiento";
import { SIN_PROCESO } from "./evaluaciones";

export type ValorBrecha = Extract<Valor, "NC" | "P">;

export interface Brecha {
  evaluacionId: string;
  norma: { slug: string; codigo: string };
  proceso: string;
  item: { id: string; codigo: string; enunciado: string };
  valor: ValorBrecha;
  responsable: string;
  accionMejora: string;
}

/** Respuesta de un ítem con lo que importa para la brecha. */
export interface RespuestaBrecha {
  valor: Valor;
  responsable: string;
  accionMejora: string;
}

interface NormaEvaluada {
  slug: string;
  codigo: string;
  apartados: readonly { proceso: string; items: readonly { id: string; codigo: string; enunciado: string }[] }[];
}

const esBrecha = (valor: Valor): valor is ValorBrecha => valor === "NC" || valor === "P";

/** Brechas de una evaluación, en el orden de la lista de verificación. */
export function brechasDeNorma(
  evaluacionId: string,
  { slug, codigo, apartados }: NormaEvaluada,
  respuestas: ReadonlyMap<string, RespuestaBrecha>,
): Brecha[] {
  return apartados.flatMap(({ proceso, items }) =>
    items.flatMap((item) => {
      const respuesta = respuestas.get(item.id);
      if (!respuesta || !esBrecha(respuesta.valor)) return [];
      return [
        {
          evaluacionId,
          norma: { slug, codigo },
          proceso: proceso.trim() || SIN_PROCESO,
          item: { id: item.id, codigo: item.codigo, enunciado: item.enunciado },
          valor: respuesta.valor,
          responsable: respuesta.responsable.trim(),
          accionMejora: respuesta.accionMejora.trim(),
        },
      ];
    }),
  );
}

/** Una brecha sin acción de mejora se señala: es lo primero que hay que atender. */
export const sinAccion = (brecha: Brecha) => brecha.accionMejora === "";

export interface FiltroBrechas {
  /** Slug de la norma. */
  norma?: string;
  proceso?: string;
  valor?: ValorBrecha;
  soloSinAccion?: boolean;
}

/** Lee el filtro de los parámetros de la URL (formulario GET); ignora valores desconocidos. */
export function leerFiltro(parametros: Record<string, string | string[] | undefined>): FiltroBrechas {
  const texto = (clave: string) => {
    const valor = parametros[clave];
    return (Array.isArray(valor) ? valor[0] : valor)?.trim() || undefined;
  };
  const valor = texto("valor");
  return {
    norma: texto("norma"),
    proceso: texto("proceso"),
    valor: valor === "NC" || valor === "P" ? valor : undefined,
    soloSinAccion: texto("sinAccion") === "1",
  };
}

export function filtrarBrechas(brechas: Brecha[], { norma, proceso, valor, soloSinAccion }: FiltroBrechas): Brecha[] {
  return brechas.filter(
    (brecha) =>
      (!norma || brecha.norma.slug === norma) &&
      (!proceso || brecha.proceso === proceso) &&
      (!valor || brecha.valor === valor) &&
      (!soloSinAccion || sinAccion(brecha)),
  );
}
