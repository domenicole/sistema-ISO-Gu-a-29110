import { beforeEach, describe, expect, it, vi } from "vitest";
import { excedeVSE } from "@/domain/organizaciones";
import * as organizaciones from "@/repositories/organizaciones";
import * as usuarios from "@/repositories/usuarios";
import { crearOrganizacion, listarOrganizaciones } from "@/services/organizaciones";

vi.mock("@/repositories/organizaciones", () => ({
  listar: vi.fn(),
  crear: vi.fn(),
}));
vi.mock("@/repositories/usuarios", () => ({
  idDeLaSesion: vi.fn(),
  buscarPerfil: vi.fn(),
  salir: vi.fn(),
}));
// redirect() de Next interrumpe la ejecución lanzando un error.
vi.mock("next/navigation", () => ({
  redirect: (ruta: string) => {
    throw new Error(`redirect:${ruta}`);
  },
}));

const nueva = { nombre: "Equipo Ágil", numPersonas: "4", perfilObjetivo: "Básico" };

function conRol(rol: string) {
  vi.mocked(usuarios.buscarPerfil).mockResolvedValue({
    id: "u1",
    nombre: "Eva",
    correo: "eva@ejemplo.test",
    rol,
    activo: true,
  });
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(usuarios.idDeLaSesion).mockResolvedValue("u1");
  conRol("evaluador");
  vi.mocked(organizaciones.crear).mockResolvedValue({ id: "o1" });
});

describe("excedeVSE", () => {
  it.each([
    [1, false],
    [25, false],
    [26, true],
  ])("%i personas → %s", (personas, esperado) => {
    expect(excedeVSE(personas)).toBe(esperado);
  });
});

describe("listarOrganizaciones", () => {
  it("la ve cualquier rol y cuenta sus evaluaciones", async () => {
    conRol("consultor");
    vi.mocked(organizaciones.listar).mockResolvedValue([
      {
        id: "o1",
        nombre: "Equipo Ágil",
        num_personas: 4,
        perfil_objetivo: "Básico",
        creado_en: "2026-12-06T10:00:00Z",
        evaluaciones: [{ count: 2 }],
      },
    ]);
    await expect(listarOrganizaciones()).resolves.toEqual([
      {
        id: "o1",
        nombre: "Equipo Ágil",
        numPersonas: 4,
        perfilObjetivo: "Básico",
        creadoEn: "2026-12-06T10:00:00Z",
        evaluaciones: 2,
      },
    ]);
  });

  it("exige sesión", async () => {
    vi.mocked(usuarios.idDeLaSesion).mockResolvedValue(null);
    await expect(listarOrganizaciones()).rejects.toThrow("redirect:/login");
  });
});

describe("crearOrganizacion", () => {
  it("el consultor no registra", async () => {
    conRol("consultor");
    await expect(crearOrganizacion(nueva)).rejects.toThrow("redirect:/sin-permiso");
    expect(organizaciones.crear).not.toHaveBeenCalled();
  });

  it("normaliza los datos y registra", async () => {
    await expect(
      crearOrganizacion({ nombre: "  Equipo Ágil ", numPersonas: "30", perfilObjetivo: " Básico " }),
    ).resolves.toBeNull();
    // Más de 25 personas se registra igual: la interfaz solo avisa.
    expect(organizaciones.crear).toHaveBeenCalledWith({
      nombre: "Equipo Ágil",
      num_personas: 30,
      perfil_objetivo: "Básico",
    });
  });

  it.each([
    [{ nombre: " " }, "Escribe el nombre."],
    [{ numPersonas: "" }, "al menos 1"],
    [{ numPersonas: "0" }, "al menos 1"],
    [{ numPersonas: "2.5" }, "entero"],
    [{ numPersonas: "muchas" }, "número de personas"],
    [{ perfilObjetivo: "x".repeat(61) }, "hasta 60"],
  ])("rechaza %o sin llegar a la base", async (cambios, mensaje) => {
    await expect(crearOrganizacion({ ...nueva, ...cambios })).resolves.toContain(mensaje);
    expect(organizaciones.crear).not.toHaveBeenCalled();
  });

  it("traduce el rechazo de la base", async () => {
    vi.mocked(organizaciones.crear).mockResolvedValue({ fallo: "sin_permiso" });
    await expect(crearOrganizacion(nueva)).resolves.toBe("Tu rol no permite registrar organizaciones.");
    vi.mocked(organizaciones.crear).mockResolvedValue({ fallo: "servicio" });
    await expect(crearOrganizacion(nueva)).resolves.toContain("No se pudo registrar");
  });
});
