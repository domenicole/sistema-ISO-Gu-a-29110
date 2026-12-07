import { renderToBuffer } from "@react-pdf/renderer";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { documentoReporte } from "@/components/reportes/reporte-pdf";
import { obtenerEvaluacion, type Evaluacion } from "@/services/evaluaciones";
import { generarXlsx, hojasReporte, nombreArchivo, obtenerReporte } from "@/services/reportes";

vi.mock("server-only", () => ({}));
vi.mock("@/services/evaluaciones", () => ({ obtenerEvaluacion: vi.fn() }));

const ID = "60000000-0000-4000-a000-000000000001";
const AHORA = new Date("2026-12-07T15:00:00Z");

const item = (id: string, codigo: string) => ({ id, codigo, enunciado: `Tarea ${codigo} con tildes: planificación` });
const respuesta = (valor: string, extra: Partial<Evaluacion["respuestas"][string]> = {}) => ({
  id: `r-${valor}`,
  valor,
  observacion: "",
  responsable: "Persona de ejemplo",
  fecha: "2026-12-06",
  accionMejora: "",
  evidencias: [],
  ...extra,
});

/** Como la evaluación de supabase/seed.sql. */
const evaluacion = {
  id: ID,
  fecha: "2026-12-06",
  porcentaje: 0,
  estado: "No iniciado",
  cerrada: false,
  organizacion: { id: "o1", nombre: "Organización de ejemplo" },
  evaluador: "Evaluador de ejemplo",
  norma: {
    slug: "29110-ejemplo",
    codigo: "ISO/IEC 29110-EJ",
    titulo: "Norma de ejemplo",
    edicion: "2026",
    apartados: [
      { proceso: "Gestión de ejemplo", items: [item("i1", "A.1.1"), item("i2", "A.1.2"), item("i3", "A.1.3")] },
      { proceso: "Implementación de ejemplo", items: [item("i4", "A.2.1"), item("i5", "A.2.2"), item("i6", "A.2.3")] },
    ],
  },
  respuestas: {
    i1: respuesta("C", {
      evidencias: [{ id: "ev1", tipo: "enlace", ruta: "https://example.com/evidencia", descripcion: "Acta" }],
    }),
    i2: respuesta("C", {
      evidencias: [{ id: "ev2", tipo: "archivo", ruta: "eval/123/plan.pdf", descripcion: "" }],
    }),
    i3: respuesta("P", { accionMejora: "Completar el producto", observacion: '=HYPERLINK("x")' }),
    i4: respuesta("NC"),
    i5: respuesta("NA"),
  },
} as unknown as Evaluacion;

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(obtenerEvaluacion).mockResolvedValue(evaluacion);
});

describe("obtenerReporte (M6, RF-13)", () => {
  it("lleva organización, norma, fecha, responsable, porcentaje y estado", async () => {
    const reporte = await obtenerReporte(ID, AHORA);

    expect(reporte).toMatchObject({
      organizacion: "Organización de ejemplo",
      norma: { codigo: "ISO/IEC 29110-EJ", edicion: "2026" },
      evaluacion: { id: ID, fecha: "2026-12-06", evaluador: "Evaluador de ejemplo", cerrada: false },
      generadoEl: "2026-12-07T15:00:00.000Z",
      // Cálculo a mano: (2 + 0,5) / (6 - 1) = 50 %, aunque la fila guarde 0.
      resultado: { porcentaje: 50, estado: "En progreso" },
      cumpleSinEvidencia: 0,
    });
    expect(reporte?.procesos.map((p) => p.resultado.porcentaje)).toEqual([83.33, 0]);
  });

  it("incluye cada ítem de la lista, también los sin responder, con sus evidencias", async () => {
    const { respuestas } = (await obtenerReporte(ID, AHORA))!;

    expect(respuestas).toHaveLength(6);
    expect(respuestas[0]).toMatchObject({
      codigo: "A.1.1",
      respuesta: "Cumple",
      evidencias: ["Acta (https://example.com/evidencia)"],
    });
    expect(respuestas[1].evidencias).toEqual(["archivo plan.pdf"]);
    expect(respuestas[5]).toMatchObject({ codigo: "A.2.3", respuesta: "Sin responder", responsable: "", fecha: null });
  });

  it("incluye las brechas NC y P con su acción de mejora", async () => {
    const { brechas } = (await obtenerReporte(ID, AHORA))!;
    expect(brechas.map((b) => [b.item.codigo, b.valor, b.accionMejora])).toEqual([
      ["A.1.3", "P", "Completar el producto"],
      ["A.2.1", "NC", ""],
    ]);
  });

  it("una evaluación que no existe devuelve null", async () => {
    vi.mocked(obtenerEvaluacion).mockResolvedValue(null);
    await expect(obtenerReporte(ID)).resolves.toBeNull();
  });

  it("exige sesión: se apoya en obtenerEvaluacion, que llama a requireRol", async () => {
    vi.mocked(obtenerEvaluacion).mockRejectedValue(new Error("redirect:/login"));
    await expect(obtenerReporte(ID)).rejects.toThrow("redirect:/login");
  });

  it("nombra el archivo con la norma y la fecha", async () => {
    const reporte = (await obtenerReporte(ID, AHORA))!;
    expect(nombreArchivo(reporte, "pdf")).toBe("reporte-29110-ejemplo-2026-12-06.pdf");
  });
});

describe("reporte en PDF", () => {
  it("genera un PDF válido con los datos del reporte", async () => {
    const reporte = (await obtenerReporte(ID, AHORA))!;
    const pdf = await renderToBuffer(documentoReporte(reporte));

    expect(pdf.subarray(0, 5).toString("latin1")).toBe("%PDF-");
    expect(pdf.length).toBeGreaterThan(2000);
    // El título del documento va en el diccionario Info, sin comprimir.
    expect(pdf.toString("latin1")).toContain("/Title");
  }, 30_000);
});

describe("reporte en hoja de cálculo", () => {
  it("tiene las hojas Resumen, Respuestas y Brechas con fecha, responsable, porcentaje y estado", async () => {
    const hojas = hojasReporte((await obtenerReporte(ID, AHORA))!);
    expect(hojas.map((h) => h.sheet)).toEqual(["Resumen", "Respuestas", "Brechas"]);

    const resumen = Object.fromEntries(
      hojas[0].data
        .slice(1, 15)
        .map(([campo, valor]) => [(campo as { value: string }).value, (valor as { value: unknown }).value]),
    );
    expect(resumen).toMatchObject({
      Organización: "Organización de ejemplo",
      "Fecha de la evaluación": "2026-12-06",
      "Responsable (evaluador)": "Evaluador de ejemplo",
      "Cumplimiento (%)": 50,
      Estado: "En progreso",
    });
    expect(hojas[1].data).toHaveLength(1 + 6);
    expect(hojas[2].data).toHaveLength(1 + 2);
  });

  it("escribe todo el texto como String, nunca como fórmula (inyección en celdas)", async () => {
    const hojas = hojasReporte((await obtenerReporte(ID, AHORA))!);
    const celdas = hojas.flatMap((h) => h.data.flat()) as { type?: unknown; value?: unknown }[];

    expect(celdas.some((c) => c.type === "Formula")).toBe(false);
    const inyectada = celdas.find((c) => typeof c.value === "string" && c.value.startsWith("="));
    expect(inyectada).toMatchObject({ type: String, value: '=HYPERLINK("x")' });
  });

  it("genera un .xlsx válido (archivo ZIP)", async () => {
    const xlsx = await generarXlsx((await obtenerReporte(ID, AHORA))!);
    expect(xlsx.subarray(0, 2).toString("latin1")).toBe("PK");
  });
});
