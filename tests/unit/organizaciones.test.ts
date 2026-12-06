import { beforeEach, describe, expect, it, vi } from "vitest";
import { excedeVSE } from "@/domain/organizaciones";
import * as organizaciones from "@/repositories/organizaciones";
import * as usuarios from "@/repositories/usuarios";
import { listarNormas } from "@/services/contenido";
import {
  crearOrganizacion,
  editarOrganizacion,
  elegirOrganizacionActiva,
  eliminarOrganizacion,
  listarOrganizaciones,
  organizacionActiva,
  perfilesSugeridos,
} from "@/services/organizaciones";

vi.mock("@/repositories/organizaciones", () => ({
  listar: vi.fn(),
  buscar: vi.fn(),
  crear: vi.fn(),
  actualizar: vi.fn(),
  eliminar: vi.fn(),
}));
vi.mock("@/services/contenido", () => ({
  listarNormas: vi.fn(),
}));
vi.mock("@/repositories/usuarios", () => ({
  idDeLaSesion: vi.fn(),
  buscarPerfil: vi.fn(),
  salir: vi.fn(),
}));
// La cookie de la organización activa, en memoria.
const galletas = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (nombre: string) => (galletas.has(nombre) ? { value: galletas.get(nombre) } : undefined),
    set: (nombre: string, valor: string) => galletas.set(nombre, valor),
    delete: (nombre: string) => galletas.delete(nombre),
  }),
}));
// redirect() de Next interrumpe la ejecución lanzando un error.
vi.mock("next/navigation", () => ({
  redirect: (ruta: string) => {
    throw new Error(`redirect:${ruta}`);
  },
}));

const ID = "50000000-0000-4000-a000-000000000009";
const nueva = { nombre: "Equipo Ágil", numPersonas: "4", perfilObjetivo: "Básico" };
const fila = {
  id: ID,
  nombre: "Equipo Ágil",
  num_personas: 4,
  perfil_objetivo: "Básico",
  creado_en: "2026-12-06T10:00:00Z",
  evaluaciones: [{ count: 2 }],
};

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
  vi.mocked(organizaciones.crear).mockResolvedValue({ id: ID });
  vi.mocked(organizaciones.buscar).mockResolvedValue(fila);
  vi.mocked(organizaciones.actualizar).mockResolvedValue(null);
  vi.mocked(organizaciones.eliminar).mockResolvedValue(null);
  galletas.clear();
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
    vi.mocked(organizaciones.listar).mockResolvedValue([fila]);
    await expect(listarOrganizaciones()).resolves.toEqual([
      {
        id: ID,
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

describe("editarOrganizacion", () => {
  it("valida y guarda los cambios", async () => {
    await expect(editarOrganizacion(ID, { ...nueva, numPersonas: "6" })).resolves.toBeNull();
    expect(organizaciones.actualizar).toHaveBeenCalledWith(ID, {
      nombre: "Equipo Ágil",
      num_personas: 6,
      perfil_objetivo: "Básico",
    });
  });

  it("no llega a la base con un id manipulado o datos inválidos", async () => {
    await expect(editarOrganizacion("1 or 1=1", nueva)).resolves.toContain("No se encontró");
    await expect(editarOrganizacion(ID, { ...nueva, nombre: "" })).resolves.toBe("Escribe el nombre.");
    expect(organizaciones.actualizar).not.toHaveBeenCalled();
  });

  it("avisa si no cambió ninguna fila", async () => {
    vi.mocked(organizaciones.actualizar).mockResolvedValue("no_encontrado");
    await expect(editarOrganizacion(ID, nueva)).resolves.toContain("No se encontró");
  });

  it("el consultor no edita", async () => {
    conRol("consultor");
    await expect(editarOrganizacion(ID, nueva)).rejects.toThrow("redirect:/sin-permiso");
  });
});

describe("eliminarOrganizacion", () => {
  it("no elimina una organización con evaluaciones", async () => {
    vi.mocked(organizaciones.eliminar).mockResolvedValue("con_evaluaciones");
    await expect(eliminarOrganizacion(ID)).resolves.toContain("tiene evaluaciones");
  });

  it("al eliminar la organización activa, la olvida", async () => {
    galletas.set("organizacion_activa", ID);
    await expect(eliminarOrganizacion(ID)).resolves.toBeNull();
    expect(galletas.has("organizacion_activa")).toBe(false);
  });

  it("el consultor no elimina", async () => {
    conRol("consultor");
    await expect(eliminarOrganizacion(ID)).rejects.toThrow("redirect:/sin-permiso");
    expect(organizaciones.eliminar).not.toHaveBeenCalled();
  });
});

describe("organización activa", () => {
  it("sin elegir no hay organización activa", async () => {
    await expect(organizacionActiva()).resolves.toBeNull();
  });

  it("se elige y se recuerda", async () => {
    await expect(elegirOrganizacionActiva(ID)).resolves.toBeNull();
    expect(galletas.get("organizacion_activa")).toBe(ID);
    await expect(organizacionActiva()).resolves.toMatchObject({ id: ID, nombre: "Equipo Ágil" });
  });

  it("no se elige una organización que no existe", async () => {
    vi.mocked(organizaciones.buscar).mockResolvedValue(null);
    await expect(elegirOrganizacionActiva(ID)).resolves.toContain("No se encontró");
    await expect(elegirOrganizacionActiva(null)).resolves.toContain("No se encontró");
    expect(galletas.size).toBe(0);
  });

  it("el consultor no elige organización activa", async () => {
    conRol("consultor");
    await expect(elegirOrganizacionActiva(ID)).rejects.toThrow("redirect:/sin-permiso");
  });
});

describe("perfilesSugeridos", () => {
  it("une los perfiles de las normas sin repetir y en orden", async () => {
    vi.mocked(listarNormas).mockResolvedValue([
      { perfiles: ["Intermedio", "Básico"] },
      { perfiles: ["Básico", "Avanzado"] },
      { perfiles: [] },
    ] as Awaited<ReturnType<typeof listarNormas>>);
    await expect(perfilesSugeridos()).resolves.toEqual(["Avanzado", "Básico", "Intermedio"]);
  });
});
