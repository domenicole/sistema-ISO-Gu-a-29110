import { describe, expect, it } from "vitest";
import type { Norma } from "@/domain/contenido";
import { construirMapa, MEDIDAS, partirLineas } from "@/domain/mapa";

// Normas ficticias: solo importan slug, tipo, orden y vínculos.
function norma(slug: string, tipo: string, orden: number, normasVinculadas: string[] = []): Norma {
  return {
    id: slug,
    familiaId: "f1",
    codigo: `COD ${slug}`,
    slug,
    titulo: `Título ${slug}`,
    edicion: "2026",
    tipo,
    proposito: "",
    introduccion: "",
    audiencia: "",
    perfiles: [],
    contenidoPrincipal: [],
    normasVinculadas,
    fuentes: [],
    enlaceOficial: null,
    tipoAcceso: null,
    enlaceVerificadoEl: null,
    orden,
  };
}

describe("partirLineas", () => {
  it("parte por palabras sin pasar del máximo", () => {
    expect(partirLineas("Guía de gestión e ingeniería", 12, 3)).toEqual(["Guía de", "gestión e", "ingeniería"]);
  });

  it("corta con «…» lo que no cabe en las líneas permitidas", () => {
    const lineas = partirLineas("Perfil básico: guía de gestión e ingeniería del software", 20, 2);
    expect(lineas).toHaveLength(2);
    expect(lineas[1].endsWith("…")).toBe(true);
    expect(lineas.every((linea) => linea.length <= 20)).toBe(true);
  });

  it("corta una palabra más larga que la línea", () => {
    expect(partirLineas("ISO/IEC-TR-29110-5-1-2:2011", 10, 1)).toEqual(["ISO/IEC-T…"]);
  });

  it("deja igual un texto corto y devuelve vacío si no hay texto", () => {
    expect(partirLineas("  Visión   general ", 28, 2)).toEqual(["Visión general"]);
    expect(partirLineas("", 28, 2)).toEqual([]);
  });
});

describe("construirMapa", () => {
  const normas = [
    norma("c", "Guías", 3, ["a"]),
    norma("a", "Visión general", 1, ["b", "c", "fuera"]),
    norma("b", "Perfiles", 2, ["a"]),
  ];

  it("agrupa por tipo en orden de lectura y numera los capítulos", () => {
    const mapa = construirMapa(normas);
    expect(mapa.grupos.map((g) => [g.numero, g.tipo])).toEqual([
      [1, "Visión general"],
      [2, "Perfiles"],
      [3, "Guías"],
    ]);
  });

  it("une cada par vinculado una sola vez, aunque ambos lo declaren", () => {
    const { relaciones } = construirMapa(normas);
    expect(relaciones.map((r) => `${r.origen}-${r.destino}`)).toEqual(["a-b", "a-c"]);
  });

  it("el vínculo vale en ambos sentidos y conserva los que no están en el mapa", () => {
    const { grupos } = construirMapa(normas);
    const nodos = new Map(grupos.flatMap((g) => g.nodos).map((n) => [n.norma.slug, n]));
    expect(nodos.get("a")!.relacionadas).toEqual(["b", "c", "fuera"]);
    expect(nodos.get("c")!.relacionadas).toEqual(["a"]);
  });

  it("ignora el vínculo de una norma consigo misma", () => {
    const { relaciones, grupos } = construirMapa([norma("a", "X", 1, ["a"])]);
    expect(relaciones).toEqual([]);
    expect(grupos[0].nodos[0].relacionadas).toEqual([]);
  });

  it("reparte los recuadros en filas y las bandas no se pisan", () => {
    const muchas = Array.from({ length: 6 }, (_, i) => norma(`g${i}`, "Guías", i + 10));
    const mapa = construirMapa([norma("a", "Visión general", 1), ...muchas]);
    const [vision, guias] = mapa.grupos;
    const { anchoNodo, altoNodo, separacionX, separacionY, porFila, margen } = MEDIDAS;

    // 6 guías: 4 en la primera fila y 2 en la segunda.
    expect(guias.nodos.map((n) => n.x)).toEqual(
      [0, 1, 2, 3, 0, 1].map((col) => margen + col * (anchoNodo + separacionX)),
    );
    expect(guias.nodos[4].y - guias.nodos[0].y).toBe(altoNodo + separacionY);
    expect(guias.y).toBeGreaterThan(vision.y + vision.alto);
    expect(mapa.ancho).toBe(2 * margen + porFila * anchoNodo + (porFila - 1) * separacionX);
    expect(mapa.alto).toBe(guias.y + guias.alto + MEDIDAS.borde);
  });

  it("con pocas normas por grupo el dibujo es más angosto", () => {
    const { ancho } = construirMapa([norma("a", "X", 1), norma("b", "Y", 2)]);
    expect(ancho).toBe(2 * MEDIDAS.margen + MEDIDAS.anchoNodo);
  });

  it("une con una recta los vecinos de fila, curva los lejanos y baja entre filas", () => {
    const { anchoNodo, altoNodo, margen, separacionX } = MEDIDAS;
    const { relaciones } = construirMapa([
      norma("a", "X", 1, ["b", "c", "d"]),
      norma("b", "X", 2),
      norma("c", "X", 3),
      norma("d", "Y", 4),
    ]);
    const trazos = new Map(relaciones.map((r) => [r.destino, r.trazo]));
    const y = MEDIDAS.borde + MEDIDAS.cabecera;

    // Vecinos: del lado derecho de «a» al izquierdo de «b», a media altura.
    expect(trazos.get("b")).toBe(`M ${margen + anchoNodo} ${y + altoNodo / 2} L ${margen + anchoNodo + separacionX} ${y + altoNodo / 2}`);
    // Misma fila sin ser vecinos: empieza y termina en el borde inferior.
    expect(trazos.get("c")).toMatch(new RegExp(`^M [\\d.]+ ${y + altoNodo} C .* ${y + altoNodo}$`));
    // Otro capítulo: termina más abajo de donde empieza.
    const [, y1] = trazos.get("d")!.match(/^M [\d.]+ (\d+)/)!;
    expect(Number(trazos.get("d")!.split(" ").at(-1))).toBeGreaterThan(Number(y1));
  });

  it("sin normas devuelve un mapa vacío", () => {
    expect(construirMapa([])).toMatchObject({ grupos: [], relaciones: [], alto: 0 });
  });
});
