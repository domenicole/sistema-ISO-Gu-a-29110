import { describe, expect, it } from "vitest";
import { MAXIMO_BYTES, nombreDeRuta, nombreSeguro, problemaDelArchivo, tipoDeArchivo } from "@/domain/evidencias";

describe("tipoDeArchivo", () => {
  it.each([
    ["acta.pdf", "application/pdf"],
    ["FOTO.JPG", "image/jpeg"],
    ["datos.csv", "text/csv"],
    ["plan.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
  ])("%s → %s", (nombre, tipo) => {
    expect(tipoDeArchivo(nombre)).toBe(tipo);
  });

  it.each(["pagina.html", "dibujo.svg", "script.js", "pdf", "sin-extension"])("%s no está permitido", (nombre) => {
    expect(tipoDeArchivo(nombre)).toBeNull();
  });
});

describe("problemaDelArchivo", () => {
  it("acepta hasta 5 MB exactos", () => {
    expect(problemaDelArchivo("acta.pdf", MAXIMO_BYTES)).toBeNull();
  });

  it("rechaza lo que pasa de 5 MB", () => {
    expect(problemaDelArchivo("acta.pdf", MAXIMO_BYTES + 1)).toContain("el máximo es 5 MB");
  });

  it("rechaza tipos no permitidos y archivos vacíos", () => {
    expect(problemaDelArchivo("pagina.html", 10)).toContain("Tipo de archivo no permitido");
    expect(problemaDelArchivo("acta.pdf", 0)).toContain("vacío");
  });
});

describe("nombreSeguro", () => {
  it.each([
    ["Acta de reunión (v2).PDF", "Acta-de-reunion-v2.PDF"],
    ["  ñandú.png", "nandu.png"],
    ["../../secreto.txt", "secreto.txt"],
    ["###", "archivo"],
  ])("%s → %s", (nombre, esperado) => {
    expect(nombreSeguro(nombre)).toBe(esperado);
  });

  it("recorta los nombres largos conservando la extensión", () => {
    const largo = nombreSeguro(`${"a".repeat(200)}.pdf`);
    expect(largo).toHaveLength(80);
    expect(largo.endsWith(".pdf")).toBe(true);
  });
});

describe("nombreDeRuta", () => {
  it("quita la carpeta y el identificador", () => {
    expect(nombreDeRuta("70000000-0000-4000-a000-000000000001/0b7c1f3e-2a4d-4c55-9f00-1234567890ab-acta.pdf")).toBe(
      "acta.pdf",
    );
  });
});
