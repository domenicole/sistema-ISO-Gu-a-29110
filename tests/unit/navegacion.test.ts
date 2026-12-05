import { describe, expect, it } from "vitest";
import { enlaceActivo, GRUPOS_NAV, gruposPara } from "@/components/marco/navegacion";

const rutas = (rol: Parameters<typeof gruposPara>[0]) =>
  gruposPara(rol).flatMap((grupo) => grupo.enlaces.map((enlace) => enlace.href));

describe("navegación principal (JEA-01)", () => {
  it("incluye todas las rutas fijas de CONTEXTO, sección 8", () => {
    expect(rutas("administrador")).toEqual([
      "/",
      "/biblioteca",
      "/biblioteca/mapa",
      "/organizaciones",
      "/tablero",
      "/admin/contenido",
      "/admin/usuarios",
    ]);
  });

  it("oculta la administración a evaluador y consultor", () => {
    for (const rol of ["evaluador", "consultor"] as const) {
      expect(rutas(rol)).not.toContain("/admin/contenido");
      expect(rutas(rol)).not.toContain("/admin/usuarios");
      expect(rutas(rol)).toContain("/biblioteca");
    }
  });

  it.each([
    ["/", "/"],
    ["/biblioteca", "/biblioteca"],
    ["/biblioteca/mapa", "/biblioteca/mapa"],
    ["/normas/29110-5-1-2", "/biblioteca"],
    ["/evaluaciones/abc", "/organizaciones"],
    ["/reportes/abc/pdf", "/tablero"],
    ["/tablero/org-1", "/tablero"],
    ["/admin/usuarios", "/admin/usuarios"],
  ])("en %s marca activo %s", (ruta, esperado) => {
    expect(enlaceActivo(ruta)).toBe(esperado);
  });

  it("no confunde prefijos parciales ni rutas desconocidas", () => {
    expect(enlaceActivo("/bibliotecas")).toBeNull();
    expect(enlaceActivo("/login")).toBeNull();
  });

  it("no marca un enlace que el rol no ve", () => {
    expect(enlaceActivo("/admin/usuarios", gruposPara("consultor"))).toBeNull();
  });

  it("cada enlace tiene etiqueta y descripción para los accesos rápidos", () => {
    for (const enlace of GRUPOS_NAV.flatMap((grupo) => grupo.enlaces)) {
      expect(enlace.etiqueta.length).toBeGreaterThan(0);
      expect(enlace.descripcion.length).toBeGreaterThan(0);
    }
  });
});
