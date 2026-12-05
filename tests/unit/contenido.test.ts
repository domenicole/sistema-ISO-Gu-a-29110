import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { esquemaNorma, porOrden, validar } from "@/domain/contenido";
import { leerContenido } from "../../scripts/contenido";
import { normaDePrueba } from "../fixtures/norma-valida";

// Esta prueba es la que avisa en el CI si alguien rompe el formato de content/.
describe("content/ (todos los JSON del repositorio)", () => {
  it("cumplen el formato de la sección 9", async () => {
    const { familias, errores } = await leerContenido();
    expect(errores).toEqual([]);
    expect(familias.map((f) => f.familia.codigo)).toContain("ISO/IEC 29110");
  });
});

describe("esquema de norma", () => {
  it("acepta una norma completa", () => {
    expect(validar(esquemaNorma, normaDePrueba(), "prueba-1.json")).toMatchObject({ ok: true });
  });

  it("indica archivo y campo de cada error", () => {
    const datos = normaDePrueba();
    const sinEnunciado = { ...datos.apartados[0].items[1], enunciado: " " };
    const invalida = {
      ...datos,
      titulo: undefined,
      tipoAcceso: "libre",
      apartados: [{ ...datos.apartados[0], items: [datos.apartados[0].items[0], sinEnunciado] }, datos.apartados[1]],
    };
    const resultado = validar(esquemaNorma, invalida, "iso-29110/prueba-1.json");
    expect(resultado.ok).toBe(false);
    if (resultado.ok) return;
    expect(resultado.errores).toEqual(
      expect.arrayContaining([
        expect.stringMatching(/^iso-29110\/prueba-1\.json › titulo: /),
        expect.stringMatching(/^iso-29110\/prueba-1\.json › tipoAcceso: /),
        "iso-29110/prueba-1.json › apartados[0].items[1].enunciado: No puede estar vacío",
      ]),
    );
  });

  it("rechaza campos desconocidos (p. ej. nombres en snake_case)", () => {
    const resultado = validar(esquemaNorma, { ...normaDePrueba(), contenido_principal: [] }, "x.json");
    expect(resultado.ok).toBe(false);
  });

  it(`exige al menos 5 ítems por norma`, () => {
    const norma = normaDePrueba();
    const resultado = validar(esquemaNorma, { ...norma, apartados: [norma.apartados[0]] }, "x.json");
    expect(resultado).toEqual({ ok: false, errores: ["x.json › apartados: Tiene 3 ítems; el mínimo por norma es 5"] });
  });

  it("rechaza códigos de apartado e ítem repetidos", () => {
    const norma = normaDePrueba();
    const [a, b] = norma.apartados;
    const resultado = validar(
      esquemaNorma,
      { ...norma, apartados: [a, { ...b, codigo: "A.1", items: [b.items[0], b.items[0]] }] },
      "x.json",
    );
    expect(resultado).toEqual({
      ok: false,
      errores: [
        "x.json › apartados: Código de apartado repetido: A.1",
        "x.json › apartados[1].items: Código de ítem repetido: B.1.1",
      ],
    });
  });

  it("permite dejar el enlace oficial pendiente de verificar (null)", () => {
    const norma = normaDePrueba({ enlaceOficial: null, tipoAcceso: null, enlaceVerificadoEl: null });
    expect(validar(esquemaNorma, norma, "x.json").ok).toBe(true);
  });

  it("rechaza enlaces que no son http(s) y fechas mal escritas", () => {
    const norma = normaDePrueba({ enlaceOficial: "javascript:alert(1)", enlaceVerificadoEl: "06/12/2026" });
    const resultado = validar(esquemaNorma, norma, "x.json");
    expect(resultado.ok).toBe(false);
    if (resultado.ok) return;
    expect(resultado.errores).toHaveLength(2);
  });
});

describe("leerContenido", () => {
  let carpeta: string;
  const escribir = (ruta: string, datos: unknown) =>
    writeFile(path.join(carpeta, ruta), typeof datos === "string" ? datos : JSON.stringify(datos));

  beforeEach(async () => {
    carpeta = await mkdtemp(path.join(tmpdir(), "contenido-"));
    await mkdir(path.join(carpeta, "demo"));
    await escribir("demo/familia.json", { codigo: "DEMO", nombre: "Demo", descripcion: "Familia de prueba" });
  });
  afterEach(() => rm(carpeta, { recursive: true, force: true }));

  it("lee la familia y sus normas", async () => {
    await escribir("demo/prueba-1.json", normaDePrueba());
    const { familias, errores } = await leerContenido(carpeta);
    expect(errores).toEqual([]);
    expect(familias).toHaveLength(1);
    expect(familias[0].normas.map((n) => n.slug)).toEqual(["prueba-1"]);
  });

  it("informa un JSON mal escrito con su archivo", async () => {
    await escribir("demo/prueba-1.json", "{ no es json");
    const { errores } = await leerContenido(carpeta);
    expect(errores).toEqual([expect.stringMatching(/^demo\/prueba-1\.json › JSON inválido: /)]);
  });

  it("exige que el slug coincida con el nombre del archivo", async () => {
    await escribir("demo/otro-nombre.json", normaDePrueba());
    const { errores } = await leerContenido(carpeta);
    expect(errores).toEqual([expect.stringContaining("demo/otro-nombre.json › slug: debe coincidir")]);
  });

  it("detecta códigos repetidos entre archivos y avisa vínculos sin archivo", async () => {
    await escribir("demo/prueba-1.json", normaDePrueba({ normasVinculadas: ["prueba-9"] }));
    await escribir("demo/prueba-2.json", normaDePrueba({ slug: "prueba-2" }));
    const { errores, avisos } = await leerContenido(carpeta);
    expect(errores).toHaveLength(2);
    expect(errores[0]).toContain("codigo: «PRUEBA-1» está en otra norma");
    expect(avisos).toEqual(["demo/prueba-1.json › normasVinculadas: «prueba-9» todavía no tiene archivo"]);
  });

  it("exige familia.json en cada carpeta", async () => {
    await mkdir(path.join(carpeta, "sin-familia"));
    const { errores } = await leerContenido(carpeta);
    expect(errores).toEqual(["sin-familia/familia.json › falta el archivo de la familia"]);
  });
});

describe("porOrden", () => {
  it("ordena por orden y luego por código con números naturales", () => {
    const lista = [
      { orden: 2, codigo: "B" },
      { orden: 1, codigo: "A.10" },
      { orden: 1, codigo: "A.2" },
    ];
    expect(lista.sort(porOrden).map((x) => x.codigo)).toEqual(["A.2", "A.10", "B"]);
  });
});
