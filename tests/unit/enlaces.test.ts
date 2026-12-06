import { describe, expect, it } from "vitest";
import type { FamiliaLeida } from "../../scripts/contenido";
import {
  clasificarRespuesta,
  dictaminar,
  esPendiente,
  informeMarkdown,
  recolectarEnlaces,
  revisarEnlace,
  type EnlaceContenido,
} from "../../scripts/enlaces";
import { normaDePrueba } from "../fixtures/norma-valida";

// Verificación de enlaces (JEA-08): solo la lógica; la red se reemplaza por respuestas fijas.
const familia = (normas: FamiliaLeida["normas"]): FamiliaLeida[] => [
  { carpeta: "prueba", familia: { codigo: "PRUEBA", nombre: "Prueba", descripcion: "Prueba" }, normas },
];

const oficial = (verificadoEl: string | null): EnlaceContenido => ({
  url: "https://example.com/norma",
  usos: [{ norma: "prueba-1", campo: "enlace oficial" }],
  verificadoEl,
});
const fuente: EnlaceContenido = {
  url: "https://example.com/fuente",
  usos: [{ norma: "prueba-1", campo: "fuente" }],
  verificadoEl: null,
};

describe("recolectarEnlaces", () => {
  it("junta enlace oficial y fuentes, y revisa una sola vez la URL repetida", () => {
    const { enlaces, sinEnlaceOficial } = recolectarEnlaces(
      familia([
        normaDePrueba({ fuentes: [{ cita: "A", url: "https://example.com/norma" }, { cita: "B" }] }),
        normaDePrueba({ slug: "prueba-2", enlaceOficial: null, fuentes: [{ cita: "C", url: "https://example.com/c" }] }),
      ]),
    );
    expect(enlaces).toEqual([
      {
        url: "https://example.com/norma",
        usos: [
          { norma: "prueba-1", campo: "enlace oficial" },
          { norma: "prueba-1", campo: "fuente" },
        ],
        verificadoEl: "2026-12-05",
      },
      { url: "https://example.com/c", usos: [{ norma: "prueba-2", campo: "fuente" }], verificadoEl: null },
    ]);
    expect(sinEnlaceOficial).toEqual(["prueba-2"]);
  });

  it("conserva la fecha de verificación aunque la URL aparezca antes como fuente", () => {
    const { enlaces } = recolectarEnlaces(
      familia([
        normaDePrueba({ slug: "a", enlaceOficial: "https://example.com/x", enlaceVerificadoEl: null, fuentes: [] }),
        normaDePrueba({ slug: "b", fuentes: [{ cita: "X", url: "https://example.com/norma" }] }),
        normaDePrueba({ slug: "c", fuentes: [] }),
      ]),
    );
    expect(enlaces.find((e) => e.url === "https://example.com/norma")?.verificadoEl).toBe("2026-12-05");
  });
});

describe("clasificarRespuesta", () => {
  it.each([
    [200, "responde"],
    [301, "responde"],
    [401, "bloqueado"],
    [403, "bloqueado"],
    [429, "bloqueado"],
    [999, "bloqueado"],
    [404, "roto"],
    [410, "roto"],
    [500, "error"],
  ] as const)("HTTP %i → %s", (codigo, estado) => {
    expect(clasificarRespuesta(codigo)).toBe(estado);
  });
});

describe("revisarEnlace", () => {
  it("devuelve el estado y el código HTTP", async () => {
    const pedir = async () => new Response("no", { status: 403 });
    await expect(revisarEnlace("https://example.com", pedir)).resolves.toEqual({ estado: "bloqueado", detalle: "HTTP 403" });
  });

  it("distingue el tiempo agotado de un sitio sin conexión", async () => {
    const agotado = async () => {
      throw new DOMException("tarde", "TimeoutError");
    };
    const caido = async () => {
      throw new TypeError("fetch failed");
    };
    await expect(revisarEnlace("https://example.com", agotado)).resolves.toEqual({ estado: "sin-respuesta", detalle: "tiempo agotado" });
    await expect(revisarEnlace("https://example.com", caido)).resolves.toEqual({ estado: "sin-respuesta", detalle: "sin conexión" });
  });
});

describe("dictaminar y esPendiente", () => {
  it("un enlace que responde es correcto", () => {
    const fila = { enlace: fuente, ...dictaminar(fuente, { estado: "responde", detalle: "HTTP 200" }) };
    expect(fila.dictamen).toBe("correcto");
    expect(esPendiente(fila)).toBe(false);
  });

  it("un enlace oficial bloqueado es correcto solo si se verificó a mano", () => {
    const bloqueado = { estado: "bloqueado", detalle: "HTTP 403" } as const;
    const verificado = { enlace: oficial("2026-12-06"), ...dictaminar(oficial("2026-12-06"), bloqueado) };
    const sinFecha = { enlace: oficial(null), ...dictaminar(oficial(null), bloqueado) };

    expect(verificado).toMatchObject({ dictamen: "correcto", nota: "HTTP 403: rechaza robots; verificado a mano el 2026-12-06" });
    expect(sinFecha.dictamen).toBe("abrir a mano");
    expect(esPendiente(verificado)).toBe(false);
    expect(esPendiente(sinFecha)).toBe(true);
  });

  it("una fuente bloqueada se avisa pero no queda pendiente", () => {
    const fila = { enlace: fuente, ...dictaminar(fuente, { estado: "bloqueado", detalle: "HTTP 429" }) };
    expect(fila.dictamen).toBe("abrir a mano");
    expect(esPendiente(fila)).toBe(false);
  });

  it("un enlace roto o sin respuesta es un fallo pendiente", () => {
    for (const revision of [
      { estado: "roto", detalle: "HTTP 404" },
      { estado: "sin-respuesta", detalle: "tiempo agotado" },
    ] as const) {
      const fila = { enlace: fuente, ...dictaminar(fuente, revision) };
      expect(fila.dictamen).toBe("fallo");
      expect(esPendiente(fila)).toBe(true);
    }
  });
});

describe("informeMarkdown", () => {
  it("lista cada enlace, las normas sin enlace oficial y el resumen", () => {
    const filas = [
      { enlace: oficial("2026-12-06"), dictamen: "correcto" as const, nota: "HTTP 200" },
      { enlace: fuente, dictamen: "fallo" as const, nota: "HTTP 404" },
    ];
    const informe = informeMarkdown(filas, ["prueba-2"], "2026-12-06");
    expect(informe).toContain("# Verificación de enlaces de content/ (2026-12-06)");
    expect(informe).toContain("| ✅ correcto | https://example.com/norma | prueba-1 (enlace oficial) | HTTP 200 |");
    expect(informe).toContain("| ❌ fallo | https://example.com/fuente | prueba-1 (fuente) | HTTP 404 |");
    expect(informe).toContain("Sin enlace oficial todavía: prueba-2.");
    expect(informe).toContain("2 enlaces: 1 correctos, 0 para abrir a mano, 1 con fallo. Pendientes: 2.");
  });
});
