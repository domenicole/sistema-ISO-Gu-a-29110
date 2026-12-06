import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/evaluaciones/nueva/route";
import { requireRol } from "@/services/auth";
import { abrirEvaluacion } from "@/services/evaluaciones";

// Contrato del botón «Evaluar» de la ficha (JEA-04 ↔ SAR-03).
vi.mock("@/services/auth", () => ({ requireRol: vi.fn() }));
vi.mock("@/services/evaluaciones", () => ({ abrirEvaluacion: vi.fn() }));

const ORIGEN = "http://localhost:3000";

function evaluar(norma?: string) {
  const datos = new FormData();
  if (norma !== undefined) datos.set("norma", norma);
  return POST(new Request(`${ORIGEN}/evaluaciones/nueva`, { method: "POST", body: datos }));
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(abrirEvaluacion).mockResolvedValue({ evaluacionId: "e1" });
});

describe("POST /evaluaciones/nueva", () => {
  it("exige administrador o evaluador", async () => {
    await evaluar("29110-5-1-2");
    expect(requireRol).toHaveBeenCalledWith("administrador", "evaluador");
  });

  it("lleva a la evaluación con 303 para que el navegador siga con GET", async () => {
    const respuesta = await evaluar("29110-5-1-2");
    expect(abrirEvaluacion).toHaveBeenCalledWith("29110-5-1-2");
    expect(respuesta.status).toBe(303);
    expect(respuesta.headers.get("location")).toBe(`${ORIGEN}/evaluaciones/e1`);
  });

  it("sin organización activa lleva a elegirla, recordando la norma", async () => {
    vi.mocked(abrirEvaluacion).mockResolvedValue({ falta: "organizacion", slug: "29110-5-1-2" });
    const respuesta = await evaluar("29110-5-1-2");
    expect(respuesta.headers.get("location")).toBe(`${ORIGEN}/organizaciones?norma=29110-5-1-2`);
  });

  it("con una norma desconocida vuelve a la biblioteca", async () => {
    vi.mocked(abrirEvaluacion).mockResolvedValue({ falta: "norma" });
    const respuesta = await evaluar();
    expect(abrirEvaluacion).toHaveBeenCalledWith(null);
    expect(respuesta.headers.get("location")).toBe(`${ORIGEN}/biblioteca`);
  });
});
