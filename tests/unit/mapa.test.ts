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

  it("reparte los recuadros en filas centradas, a la derecha de los capítulos, y las franjas no se pisan", () => {
    const muchas = Array.from({ length: 6 }, (_, i) => norma(`g${i}`, "Guías", i + 10));
    const mapa = construirMapa([norma("a", "Visión general", 1), ...muchas]);
    const [vision, guias] = mapa.grupos;
    const { anchoNodo, altoNodo, separacionX, separacionY, porFila, margen, borde, anchoEtiqueta } = MEDIDAS;
    const paso = anchoNodo + separacionX;

    expect(mapa.inicioNodos).toBe(borde + anchoEtiqueta + margen);
    // 6 guías: 4 en la primera fila y 2 en la segunda, centradas.
    expect(guias.nodos.map((n) => n.x)).toEqual(
      [0, 1, 2, 3, 1, 2].map((col) => mapa.inicioNodos + col * paso),
    );
    // Una sola norma en su capítulo: en medio de las cuatro columnas.
    expect(vision.nodos[0].x).toBe(mapa.inicioNodos + 1.5 * paso);
    expect(guias.nodos[4].y - guias.nodos[0].y).toBe(altoNodo + separacionY);
    expect(guias.y).toBeGreaterThan(vision.y + vision.alto);
    expect(mapa.ancho).toBe(mapa.inicioNodos + porFila * anchoNodo + (porFila - 1) * separacionX + margen + borde);
    expect(mapa.alto).toBe(guias.y + guias.alto + borde);
  });

  it("con pocas normas por grupo el dibujo es más angosto", () => {
    const { ancho, inicioNodos } = construirMapa([norma("a", "X", 1), norma("b", "Y", 2)]);
    expect(ancho).toBe(inicioNodos + MEDIDAS.anchoNodo + MEDIDAS.margen + MEDIDAS.borde);
  });

  it("une con una recta los vecinos de fila; los demás salen por abajo y llegan por arriba", () => {
    const { anchoNodo, altoNodo } = MEDIDAS;
    const mapa = construirMapa([
      norma("a", "X", 1, ["b", "c", "d"]),
      norma("b", "X", 2),
      norma("c", "X", 3),
      norma("d", "Y", 4),
    ]);
    const nodos = new Map(mapa.grupos.flatMap((g) => g.nodos).map((n) => [n.norma.slug, n]));
    const relacion = new Map(mapa.relaciones.map((r) => [r.destino, r]));
    const a = nodos.get("a")!;
    const medio = a.y + altoNodo / 2;

    // Vecinos: del lado derecho de «a» al izquierdo de «b», a media altura.
    expect(relacion.get("b")!.trazo).toBe(`M ${a.x + anchoNodo} ${medio} L ${nodos.get("b")!.x} ${medio}`);
    // Misma fila sin ser vecinos: sale y llega por el borde inferior.
    const c = relacion.get("c")!.puntos;
    expect([c[0][1], c.at(-1)![1]]).toEqual([a.y + altoNodo, a.y + altoNodo]);
    // Otro capítulo: sale por debajo de «a» y llega por arriba de «d».
    const d = relacion.get("d")!.puntos;
    expect([d[0][1], d.at(-1)![1]]).toEqual([a.y + altoNodo, nodos.get("d")!.y]);
  });

  describe("con muchos vínculos, también entre capítulos lejanos", () => {
    // 3 capítulos y 5 filas; «a1» y «c3» se vinculan con casi todo.
    const slugs = ["a1", "a2", "b1", "b2", "b3", "b4", "b5", "b6", "c1", "c2", "c3", "c4", "c5", "c6"];
    const tipo = (slug: string) => ({ a: "Visión general", b: "Perfiles", c: "Guías" })[slug[0] as "a" | "b" | "c"];
    const vinculos: Record<string, string[]> = {
      a1: slugs.filter((s) => s !== "a1"),
      c3: ["a2", "b1", "b5", "c1", "c6"],
      b2: ["c5", "b4"],
    };
    const mapa = construirMapa(slugs.map((s, i) => norma(s, tipo(s), i + 1, vinculos[s] ?? [])));
    const nodos = mapa.grupos.flatMap((g) => g.nodos);

    it("las líneas son horizontales o verticales", () => {
      for (const { puntos } of mapa.relaciones) {
        for (let i = 1; i < puntos.length; i++) {
          const [[x1, y1], [x2, y2]] = [puntos[i - 1], puntos[i]];
          expect(x1 === x2 || y1 === y2).toBe(true);
        }
      }
    });

    it("ninguna línea pasa por encima de un recuadro", () => {
      const { anchoNodo, altoNodo } = MEDIDAS;
      for (const { origen, destino, puntos } of mapa.relaciones) {
        for (let i = 1; i < puntos.length; i++) {
          const [x1, x2] = [puntos[i - 1][0], puntos[i][0]].toSorted((p, q) => p - q);
          const [y1, y2] = [puntos[i - 1][1], puntos[i][1]].toSorted((p, q) => p - q);
          for (const nodo of nodos) {
            const dentro =
              x2 > nodo.x && x1 < nodo.x + anchoNodo && y2 > nodo.y && y1 < nodo.y + altoNodo;
            expect(dentro, `${origen}-${destino} cruza ${nodo.norma.slug}`).toBe(false);
          }
        }
      }
    });

    it("no hay dos líneas que salgan o lleguen por el mismo punto", () => {
      const extremos = mapa.relaciones.flatMap(({ puntos }) => [puntos[0], puntos.at(-1)!].map((p) => p.join(",")));
      expect(new Set(extremos).size).toBe(extremos.length);
    });
  });

  it("sin normas devuelve un mapa vacío", () => {
    expect(construirMapa([])).toMatchObject({ grupos: [], relaciones: [], alto: 0 });
  });
});
