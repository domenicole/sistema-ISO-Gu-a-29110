import { describe, expect, it } from "vitest";
import { agruparPorProceso, cumpleSinEvidencia, SIN_PROCESO } from "@/domain/evaluaciones";

const apartado = (codigo: string, proceso: string) => ({ codigo, proceso });

describe("agruparPorProceso", () => {
  it("agrupa por proceso respetando el orden de los apartados", () => {
    const grupos = agruparPorProceso([
      apartado("GP.1", "Gestión del Proyecto"),
      apartado("GP.2", "Gestión del Proyecto"),
      apartado("IS.1", "Implementación de Software"),
      apartado("GP.3", "Gestión del Proyecto"),
    ]);
    expect(grupos.map((grupo) => [grupo.proceso, grupo.apartados.map((a) => a.codigo)])).toEqual([
      ["Gestión del Proyecto", ["GP.1", "GP.2", "GP.3"]],
      ["Implementación de Software", ["IS.1"]],
    ]);
  });

  it("los apartados sin proceso van juntos con un nombre visible", () => {
    const grupos = agruparPorProceso([apartado("A", ""), apartado("B", "  ")]);
    expect(grupos).toHaveLength(1);
    expect(grupos[0].proceso).toBe(SIN_PROCESO);
  });

  it("sin apartados no hay grupos", () => {
    expect(agruparPorProceso([])).toEqual([]);
  });
});

describe("cumpleSinEvidencia", () => {
  it.each([
    ["C", 0, true],
    ["C", 1, false],
    ["P", 0, false],
    ["NC", 0, false],
    ["NA", 0, false],
  ] as const)("%s con %i evidencias → %s", (valor, cantidad, esperado) => {
    expect(cumpleSinEvidencia({ valor, evidencias: Array(cantidad).fill({}) })).toBe(esperado);
  });
});
