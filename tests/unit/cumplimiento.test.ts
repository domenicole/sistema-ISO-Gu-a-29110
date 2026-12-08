import { describe, expect, it } from "vitest";
import {
  calcularCumplimiento,
  calcularNorma,
  calcularPorProceso,
  conDiferencia,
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
      c: 0,
      p: 0,
      nc: 0,
      na: 0,
      sinResponder: 6,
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
      c: 2,
      p: 1,
      nc: 1,
      na: 2,
      sinResponder: 0,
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

describe("calcularCumplimiento: límites de la tabla de rangos", () => {
  /** Resultado con `c` ítems C de `total` (el resto NC): porcentaje = c / total × 100. */
  const conC = (c: number, total: number) =>
    calcularCumplimiento(total, [...repetir("C", c), ...repetir("NC", total - c)]);

  it.each([
    [39, 100, 39, "En inicio"],
    [40, 100, 40, "En progreso"],
    [79, 100, 79, "En progreso"],
    [80, 100, 80, "Casi conforme"],
    [99, 100, 99, "Casi conforme"],
    [100, 100, 100, "Conforme"],
  ] as const)("%i de %i C: %d % → %s", (c, total, porcentaje, estado) => {
    expect(conC(c, total)).toMatchObject({ porcentaje, estado });
  });

  it("clasifica con el valor sin redondear: 39,5 % es «En inicio» (decisión 1)", () => {
    // (79 + 0,5 × 0) / 200 × 100 = 39,5
    expect(conC(79, 200)).toMatchObject({ porcentaje: 39.5, estado: "En inicio" });
  });

  it("clasifica con el valor sin redondear: 99,6 % es «Casi conforme» (decisión 1)", () => {
    expect(conC(249, 250)).toMatchObject({ porcentaje: 99.6, estado: "Casi conforme" });
  });

  it("99,999 % se muestra como 100 pero sigue «Casi conforme»", () => {
    expect(conC(99_999, 100_000)).toMatchObject({ porcentaje: 100, estado: "Casi conforme" });
  });

  it("los P cuentan la mitad también en los límites: 39 C + 2 P de 100 = 40 %", () => {
    const r = calcularCumplimiento(100, [...repetir("C", 39), "P", "P"]);
    expect(r).toMatchObject({ porcentaje: 40, estado: "En progreso", sinResponder: 59 });
  });

  it("los NA no penalizan: 8 C y 2 NA de 10 = 100 % «Conforme»", () => {
    const r = calcularCumplimiento(10, [...repetir("C", 8), "NA", "NA"]);
    expect(r).toMatchObject({ porcentaje: 100, estado: "Conforme" });
  });
});

describe("calcularCumplimiento: totales y entradas inválidas", () => {
  it("total cero: 0 %, «No iniciado» y sin ítems aplicables", () => {
    const r = calcularCumplimiento(0, []);
    expect(r).toEqual({ porcentaje: 0, estado: "No iniciado", c: 0, p: 0, nc: 0, na: 0, sinResponder: 0 });
    expect(sinItemsAplicables(r)).toBe(true);
  });

  it("solo NA con ítems pendientes: 0 % «En inicio» y todavía hay ítems aplicables", () => {
    const r = calcularCumplimiento(3, ["NA"]);
    expect(r).toMatchObject({ porcentaje: 0, estado: "En inicio", sinResponder: 2 });
    expect(sinItemsAplicables(r)).toBe(false);
  });

  it.each([-1, 2.5, Number.NaN])("rechaza un total inválido (%d)", (total) => {
    expect(() => calcularCumplimiento(total, [])).toThrow(RangeError);
  });

  it("rechaza más respuestas que ítems", () => {
    expect(() => calcularCumplimiento(1, ["C", "C"])).toThrow(RangeError);
  });
});

describe("calcularPorProceso (decisión 5)", () => {
  it("sin ítems devuelve una lista vacía", () => {
    expect(calcularPorProceso([])).toEqual([]);
  });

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

describe("calcularNorma", () => {
  const apartados = [
    { proceso: "Gestión", items: [{ id: "a" }, { id: "b" }] },
    { proceso: "Implementación", items: [{ id: "c" }] },
  ];

  it("cuenta todos los ítems de la lista; los no respondidos siguen en T", () => {
    const { resultado } = calcularNorma(
      apartados,
      new Map<string, Valor>([
        ["a", "C"],
        ["c", "P"],
      ]),
    );
    expect(resultado).toMatchObject({ porcentaje: 50, c: 1, p: 1, sinResponder: 1 });
  });

  it("calcula también cada proceso con sus propios ítems", () => {
    const { procesos } = calcularNorma(
      apartados,
      new Map<string, Valor>([
        ["a", "C"],
        ["c", "P"],
      ]),
    );
    expect(procesos).toEqual([
      { proceso: "Gestión", resultado: expect.objectContaining({ porcentaje: 50, sinResponder: 1 }) },
      { proceso: "Implementación", resultado: expect.objectContaining({ porcentaje: 50, p: 1 }) },
    ]);
  });

  it("ignora respuestas a ítems que ya no están en la lista", () => {
    const { resultado } = calcularNorma(
      apartados,
      new Map<string, Valor>([
        ["a", "C"],
        ["borrado", "NC"],
      ]),
    );
    expect(resultado).toMatchObject({ c: 1, nc: 0, sinResponder: 2 });
  });
});

describe("conDiferencia (RF-14)", () => {
  it("la primera no tiene diferencia; las demás, en puntos porcentuales respecto a la anterior", () => {
    const evolucion = conDiferencia([
      { id: "a", resultado: calcularCumplimiento(3, ["C"]) }, // 33,33
      { id: "b", resultado: calcularCumplimiento(3, ["C", "C"]) }, // 66,67
      { id: "c", resultado: calcularCumplimiento(3, ["C", "C"]) }, // sin cambio
      { id: "d", resultado: calcularCumplimiento(3, ["C", "NC", "NC"]) }, // baja
    ]);
    expect(evolucion.map((p) => [p.id, p.diferencia])).toEqual([
      ["a", null],
      ["b", 33.34],
      ["c", 0],
      ["d", -33.34],
    ]);
  });

  it("sin evaluaciones devuelve una lista vacía", () => {
    expect(conDiferencia([])).toEqual([]);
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
      c: 2,
      p: 0,
      nc: 1,
      na: 1,
      sinResponder: 6,
    });
  });

  it("sin normas evaluadas: «No iniciado»", () => {
    expect(sumarResultados([]).estado).toBe("No iniciado");
  });
});
