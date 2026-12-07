import { describe, expect, it } from "vitest";
import {
  calcularCumplimiento,
  calcularPorProceso,
  sinItemsAplicables,
  sumarResultados,
  type Valor,
} from "@/domain/cumplimiento";
import { SIN_PROCESO } from "@/domain/evaluaciones";

/** n respuestas iguales. */
const repetir = (valor: Valor, n: number): Valor[] => Array<Valor>(n).fill(valor);

describe("calcularCumplimiento (RF-09, RF-10)", () => {
  it("sin respuestas: 0 % y «No iniciado»; los ítems sin responder cuentan en T", () => {
    expect(calcularCumplimiento(6, [])).toEqual({
      porcentaje: 0,
      estado: "No iniciado",
      c: 0, p: 0, nc: 0, na: 0, sinResponder: 6,
    });
  });

  it("todo C: 100 % y «Conforme»", () => {
    const r = calcularCumplimiento(5, repetir("C", 5));
    expect(r.porcentaje).toBe(100);
    expect(r.estado).toBe("Conforme");
    expect(r.c).toBe(5);
  });

  it("todo NC: 0 % y «En inicio», porque ya hay respuestas (decisión 2)", () => {
    const r = calcularCumplimiento(4, repetir("NC", 4));
    expect(r.porcentaje).toBe(0);
    expect(r.estado).toBe("En inicio");
    expect(r.nc).toBe(4);
  });

  it("todo NA: 0 %, «No iniciado» y aviso «Sin ítems aplicables» (decisión 3)", () => {
    const r = calcularCumplimiento(3, repetir("NA", 3));
    expect(r.porcentaje).toBe(0);
    expect(r.estado).toBe("No iniciado");
    expect(sinItemsAplicables(r)).toBe(true);
  });

  it("mezcla con NA: los NA salen del denominador", () => {
    // (2 + 0,5 × 1) / (6 − 2) × 100 = 62,5
    const r = calcularCumplimiento(6, ["C", "C", "P", "NC", "NA", "NA"]);
    expect(r).toEqual({
      porcentaje: 62.5,
      estado: "En progreso",
      c: 2, p: 1, nc: 1, na: 2, sinResponder: 0,
    });
    expect(sinItemsAplicables(r)).toBe(false);
  });

  it("solo P: cada parcial vale la mitad", () => {
    const r = calcularCumplimiento(4, repetir("P", 4));
    expect(r.porcentaje).toBe(50);
    expect(r.estado).toBe("En progreso");
  });

  it("redondea el porcentaje a 2 decimales", () => {
    // 1 / 3 × 100 = 33,333…
    expect(calcularCumplimiento(3, ["C"]).porcentaje).toBe(33.33);
  });
});

describe("calcularPorProceso (decisión 5)", () => {
  it("aplica la fórmula a los ítems de cada proceso, en el orden en que aparecen", () => {
    const resultado = calcularPorProceso([
      { proceso: "Gestión del Proyecto", valor: "C" },
      { proceso: "Implementación de Software", valor: "NC" },
      { proceso: "Gestión del Proyecto", valor: "P" },
      { proceso: "Implementación de Software", valor: null },
      { proceso: " ", valor: "C" },
    ]);

    expect(resultado.map((g) => g.proceso)).toEqual([
      "Gestión del Proyecto",
      "Implementación de Software",
      SIN_PROCESO,
    ]);
    expect(resultado[0].resultado.porcentaje).toBe(75);
    expect(resultado[1].resultado).toMatchObject({ porcentaje: 0, nc: 1, sinResponder: 1 });
    expect(resultado[2].resultado.estado).toBe("Conforme");
  });
});

describe("sumarResultados (decisión 5, por organización)", () => {
  it("suma C, P, T y NA de cada norma y recalcula, sin promediar porcentajes", () => {
    const normaA = calcularCumplimiento(2, ["C", "C"]); // 100 %
    const normaB = calcularCumplimiento(8, ["NC", "NA"]); // 0 %, 6 sin responder
    const total = sumarResultados([normaA, normaB]);

    // (2 + 0) / (10 − 1) × 100 = 22,22 (el promedio daría 50)
    expect(total).toEqual({
      porcentaje: 22.22,
      estado: "En inicio",
      c: 2, p: 0, nc: 1, na: 1, sinResponder: 6,
    });
  });

  it("sin normas evaluadas: «No iniciado»", () => {
    expect(sumarResultados([]).estado).toBe("No iniciado");
  });
});
