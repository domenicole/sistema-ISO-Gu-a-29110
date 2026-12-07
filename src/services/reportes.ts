// Reportes de una evaluación (M6, RF-13): organización, norma, fecha, responsable,
// porcentaje, estado, respuestas, evidencias y brechas. Exigen sesión (cualquier rol):
// obtenerEvaluacion llama a requireRol. El PDF se dibuja en src/components/reportes/.
import "server-only";
import writeExcelFile, { type Cell, type SheetData } from "write-excel-file/node";
import { brechasDeNorma, sinAccion, type Brecha, type RespuestaBrecha } from "@/domain/brechas";
import { calcularNorma, type ResultadoNorma } from "@/domain/cumplimiento";
import { ETIQUETA_VALOR, cumpleSinEvidencia } from "@/domain/evaluaciones";
import { obtenerEvaluacion } from "@/services/evaluaciones";
import type { Evidencia } from "@/services/evidencias";

export interface FilaRespuesta {
  proceso: string;
  codigo: string;
  enunciado: string;
  /** «Cumple», «No cumple»… o «Sin responder». */
  respuesta: string;
  responsable: string;
  fecha: string | null;
  observacion: string;
  accionMejora: string;
  evidencias: string[];
}

export interface Reporte extends ResultadoNorma {
  organizacion: string;
  norma: { slug: string; codigo: string; titulo: string; edicion: string };
  evaluacion: { id: string; fecha: string; evaluador: string | null; cerrada: boolean };
  /** Momento en que se generó el reporte (ISO 8601). */
  generadoEl: string;
  respuestas: FilaRespuesta[];
  brechas: Brecha[];
  /** Ítems «Cumple» sin evidencia (decisión 4). */
  cumpleSinEvidencia: number;
}

/** Texto de una evidencia: un enlace muestra su URL; un archivo, su nombre. */
function textoEvidencia({ tipo, ruta, descripcion }: Evidencia): string {
  const detalle = tipo === "enlace" ? ruta : `archivo ${ruta.split("/").at(-1)}`;
  return descripcion ? `${descripcion} (${detalle})` : detalle;
}

/**
 * Datos del reporte de una evaluación, o null si no existe. El porcentaje se calcula con
 * sus respuestas actuales, igual que el tablero.
 */
export async function obtenerReporte(evaluacionId: string, ahora = new Date()): Promise<Reporte | null> {
  const evaluacion = await obtenerEvaluacion(evaluacionId);
  if (!evaluacion) return null;
  const { norma, respuestas } = evaluacion;

  const valores = new Map(Object.entries(respuestas).map(([item, r]) => [item, r.valor]));
  const paraBrechas = new Map<string, RespuestaBrecha>(Object.entries(respuestas));

  return {
    organizacion: evaluacion.organizacion.nombre,
    norma: { slug: norma.slug, codigo: norma.codigo, titulo: norma.titulo, edicion: norma.edicion },
    evaluacion: {
      id: evaluacion.id,
      fecha: evaluacion.fecha,
      evaluador: evaluacion.evaluador,
      cerrada: evaluacion.cerrada,
    },
    generadoEl: ahora.toISOString(),
    ...calcularNorma(norma.apartados, valores),
    respuestas: norma.apartados.flatMap(({ proceso, items }) =>
      items.map((item) => {
        const r = respuestas[item.id];
        return {
          proceso,
          codigo: item.codigo,
          enunciado: item.enunciado,
          respuesta: r ? ETIQUETA_VALOR[r.valor] : "Sin responder",
          responsable: r?.responsable ?? "",
          fecha: r?.fecha ?? null,
          observacion: r?.observacion ?? "",
          accionMejora: r?.accionMejora ?? "",
          evidencias: r?.evidencias.map(textoEvidencia) ?? [],
        };
      }),
    ),
    brechas: brechasDeNorma(evaluacion.id, norma, paraBrechas),
    cumpleSinEvidencia: Object.values(respuestas).filter(cumpleSinEvidencia).length,
  };
}

/** Nombre del archivo descargado: «reporte-29110-5-1-2-2026-12-07.xlsx». */
export function nombreArchivo(reporte: Reporte, extension: "pdf" | "xlsx"): string {
  return `reporte-${reporte.norma.slug}-${reporte.evaluacion.fecha.slice(0, 10)}.${extension}`;
}

// Hoja de cálculo ------------------------------------------------------------
// Todo el texto va como celda de tipo String: Excel no evalúa como fórmula un valor que
// empiece con «=», «+», «-» o «@» escrito por una persona (inyección de fórmulas).

const texto = (value: string | null | undefined): Cell => ({ value: value ?? "", type: String, wrap: true });
const numero = (value: number): Cell => ({ value, type: Number });
const encabezado = (value: string): Cell => ({ value, type: String, fontWeight: "bold" });

/** Las tres hojas del reporte: resumen, respuestas y brechas. */
export function hojasReporte(reporte: Reporte): { sheet: string; data: SheetData; columns: { width: number }[] }[] {
  const { resultado: r } = reporte;
  const resumen: SheetData = [
    [encabezado("Campo"), encabezado("Valor")],
    [texto("Organización"), texto(reporte.organizacion)],
    [texto("Norma"), texto(`${reporte.norma.codigo} · ${reporte.norma.titulo} (${reporte.norma.edicion})`)],
    [texto("Fecha de la evaluación"), texto(reporte.evaluacion.fecha)],
    [texto("Responsable (evaluador)"), texto(reporte.evaluacion.evaluador ?? "Sin registrar")],
    [texto("Situación"), texto(reporte.evaluacion.cerrada ? "Cerrada" : "Abierta")],
    [texto("Cumplimiento (%)"), numero(r.porcentaje)],
    [texto("Estado"), texto(r.estado)],
    [texto("Cumple (C)"), numero(r.c)],
    [texto("Cumple parcialmente (P)"), numero(r.p)],
    [texto("No cumple (NC)"), numero(r.nc)],
    [texto("No aplica (NA)"), numero(r.na)],
    [texto("Sin responder"), numero(r.sinResponder)],
    [texto("«Cumple» sin evidencia"), numero(reporte.cumpleSinEvidencia)],
    [texto("Generado el"), texto(reporte.generadoEl)],
    [],
    [encabezado("Proceso"), encabezado("Cumplimiento (%)"), encabezado("Estado")],
    ...reporte.procesos.map(({ proceso, resultado }) => [
      texto(proceso),
      numero(resultado.porcentaje),
      texto(resultado.estado),
    ]),
  ];

  const respuestas: SheetData = [
    [
      "Proceso",
      "Ítem",
      "Enunciado",
      "Respuesta",
      "Responsable",
      "Fecha",
      "Observación",
      "Acción de mejora",
      "Evidencias",
    ].map(encabezado),
    ...reporte.respuestas.map((fila) => [
      texto(fila.proceso),
      texto(fila.codigo),
      texto(fila.enunciado),
      texto(fila.respuesta),
      texto(fila.responsable),
      texto(fila.fecha),
      texto(fila.observacion),
      texto(fila.accionMejora),
      texto(fila.evidencias.join("\n")),
    ]),
  ];

  const brechas: SheetData = [
    ["Proceso", "Ítem", "Enunciado", "Respuesta", "Responsable", "Acción de mejora"].map(encabezado),
    ...reporte.brechas.map((brecha) => [
      texto(brecha.proceso),
      texto(brecha.item.codigo),
      texto(brecha.item.enunciado),
      texto(ETIQUETA_VALOR[brecha.valor]),
      texto(brecha.responsable || "Sin asignar"),
      texto(sinAccion(brecha) ? "SIN ACCIÓN DE MEJORA" : brecha.accionMejora),
    ]),
  ];

  return [
    { sheet: "Resumen", data: resumen, columns: [{ width: 28 }, { width: 60 }, { width: 14 }] },
    {
      sheet: "Respuestas",
      data: respuestas,
      columns: [20, 10, 50, 18, 20, 12, 40, 40, 40].map((width) => ({ width })),
    },
    { sheet: "Brechas", data: brechas, columns: [20, 10, 50, 18, 20, 40].map((width) => ({ width })) },
  ];
}

/** Archivo .xlsx del reporte. */
export async function generarXlsx(reporte: Reporte): Promise<Buffer> {
  return writeExcelFile(hojasReporte(reporte)).toBuffer();
}
