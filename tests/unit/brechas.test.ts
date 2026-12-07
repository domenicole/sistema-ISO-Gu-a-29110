import { describe, expect, it } from "vitest";
import { brechasDeNorma, filtrarBrechas, leerFiltro, sinAccion, type RespuestaBrecha } from "@/domain/brechas";
import { SIN_PROCESO } from "@/domain/evaluaciones";

const item = (id: string) => ({ id, codigo: id.toUpperCase(), enunciado: `Enunciado ${id}` });
const norma = {
  slug: "29110-5-1-2",
  codigo: "ISO/IEC 29110-5-1-2",
  apartados: [
    { proceso: "Gestión del Proyecto", items: [item("gp1"), item("gp2"), item("gp3")] },
    { proceso: "", items: [item("x1")] },
    { proceso: "Implementación de Software", items: [item("is1"), item("is2")] },
  ],
};
const r = (valor: RespuestaBrecha["valor"], accionMejora = "", responsable = "Ana"): RespuestaBrecha => ({
  valor,
  accionMejora,
  responsable,
});

const respuestas = new Map<string, RespuestaBrecha>([
  ["gp1", r("C")],
  ["gp2", r("P", "  Completar el plan  ")],
  ["gp3", r("NA")],
  ["x1", r("NC", "", "  ")],
  ["is1", r("NC", "Escribir pruebas")],
  // is2 sin responder: no es brecha todavía.
]);

describe("brechasDeNorma (RF-12)", () => {
  const brechas = brechasDeNorma("e1", norma, respuestas);

  it("solo toma NC y P, en el orden de la lista de verificación", () => {
    expect(brechas.map((b) => [b.item.id, b.valor])).toEqual([
      ["gp2", "P"],
      ["x1", "NC"],
      ["is1", "NC"],
    ]);
  });

  it("lleva norma, proceso, responsable y acción de mejora, sin espacios sobrantes", () => {
    expect(brechas[0]).toEqual({
      evaluacionId: "e1",
      norma: { slug: "29110-5-1-2", codigo: "ISO/IEC 29110-5-1-2" },
      proceso: "Gestión del Proyecto",
      item: { id: "gp2", codigo: "GP2", enunciado: "Enunciado gp2" },
      valor: "P",
      responsable: "Ana",
      accionMejora: "Completar el plan",
    });
  });

  it("un apartado sin proceso se agrupa como «Sin proceso asignado»", () => {
    expect(brechas[1]).toMatchObject({ proceso: SIN_PROCESO, responsable: "" });
  });

  it("señala las brechas sin acción de mejora", () => {
    expect(brechas.map(sinAccion)).toEqual([false, true, false]);
  });

  it("sin respuestas no hay brechas", () => {
    expect(brechasDeNorma("e1", norma, new Map())).toEqual([]);
  });
});

describe("filtros de brechas", () => {
  const brechas = brechasDeNorma("e1", norma, respuestas);

  it("sin filtro devuelve todas", () => {
    expect(filtrarBrechas(brechas, {})).toHaveLength(3);
  });

  it("filtra por norma, proceso, valor y «solo sin acción», combinables", () => {
    expect(filtrarBrechas(brechas, { norma: "otra" })).toEqual([]);
    expect(filtrarBrechas(brechas, { norma: "29110-5-1-2" })).toHaveLength(3);
    expect(filtrarBrechas(brechas, { proceso: "Implementación de Software" }).map((b) => b.item.id)).toEqual(["is1"]);
    expect(filtrarBrechas(brechas, { valor: "NC" }).map((b) => b.item.id)).toEqual(["x1", "is1"]);
    expect(filtrarBrechas(brechas, { valor: "NC", soloSinAccion: true }).map((b) => b.item.id)).toEqual(["x1"]);
  });

  it("lee el filtro de la URL e ignora valores desconocidos o vacíos", () => {
    expect(leerFiltro({ norma: "29110-5-1-2", proceso: " Gestión ", valor: "NC", sinAccion: "1" })).toEqual({
      norma: "29110-5-1-2",
      proceso: "Gestión",
      valor: "NC",
      soloSinAccion: true,
    });
    expect(leerFiltro({ norma: "", valor: "C", sinAccion: "si" })).toEqual({
      norma: undefined,
      proceso: undefined,
      valor: undefined,
      soloSinAccion: false,
    });
    expect(leerFiltro({ valor: ["P", "NC"] }).valor).toBe("P");
  });
});
