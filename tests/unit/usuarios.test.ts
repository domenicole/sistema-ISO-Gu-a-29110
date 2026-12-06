import { beforeEach, describe, expect, it, vi } from "vitest";
import * as usuarios from "@/repositories/usuarios";
import { cambiarCuenta, crearCuenta, listarCuentas } from "@/services/usuarios";

vi.mock("@/repositories/usuarios", () => ({
  idDeLaSesion: vi.fn(),
  buscarPerfil: vi.fn(),
  salir: vi.fn(),
  listarPerfiles: vi.fn(),
  crearCuenta: vi.fn(),
  cambiarPerfil: vi.fn(),
}));
// redirect() de Next interrumpe la ejecución lanzando un error.
vi.mock("next/navigation", () => ({
  redirect: (ruta: string) => {
    throw new Error(`redirect:${ruta}`);
  },
}));

const ID = "00000000-0000-4000-a000-000000000002";
const nueva = { nombre: "Eva", correo: "eva@ejemplo.test", clave: "12345678", rol: "evaluador" };

function conRol(rol: string) {
  vi.mocked(usuarios.buscarPerfil).mockResolvedValue({
    id: "u1",
    nombre: "Ana",
    correo: "ana@ejemplo.test",
    rol,
    activo: true,
  });
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(usuarios.idDeLaSesion).mockResolvedValue("u1");
  conRol("administrador");
  vi.mocked(usuarios.crearCuenta).mockResolvedValue({ id: ID });
  vi.mocked(usuarios.cambiarPerfil).mockResolvedValue(null);
});

describe("administración de cuentas: solo el administrador", () => {
  it.each(["evaluador", "consultor"])("no deja pasar a un %s", async (rol) => {
    conRol(rol);
    for (const caso of [listarCuentas(), crearCuenta(nueva), cambiarCuenta({ id: ID, activo: false })]) {
      await expect(caso).rejects.toThrow("redirect:/sin-permiso");
    }
    expect(usuarios.listarPerfiles).not.toHaveBeenCalled();
    expect(usuarios.crearCuenta).not.toHaveBeenCalled();
    expect(usuarios.cambiarPerfil).not.toHaveBeenCalled();
  });
});

describe("crearCuenta", () => {
  it("normaliza los datos, crea la cuenta y le asigna el rol", async () => {
    await expect(
      crearCuenta({ ...nueva, nombre: "  Eva ", correo: " Eva@Ejemplo.TEST " }),
    ).resolves.toBeNull();
    expect(usuarios.crearCuenta).toHaveBeenCalledWith({
      nombre: "Eva",
      correo: "eva@ejemplo.test",
      clave: "12345678",
    });
    expect(usuarios.cambiarPerfil).toHaveBeenCalledWith(ID, { rol: "evaluador" });
  });

  it.each([
    [{ nombre: " " }, "Escribe el nombre."],
    [{ correo: "eva" }, "correo válido"],
    [{ clave: "1234567" }, "al menos 8"],
    [{ clave: "x".repeat(73) }, "hasta 72"],
    [{ rol: "dueño" }, "Elige un rol."],
  ])("rechaza %o sin llegar a la base", async (cambios, mensaje) => {
    await expect(crearCuenta({ ...nueva, ...cambios })).resolves.toContain(mensaje);
    expect(usuarios.crearCuenta).not.toHaveBeenCalled();
  });

  it("avisa de un correo repetido", async () => {
    vi.mocked(usuarios.crearCuenta).mockResolvedValue({ fallo: "correo_repetido" });
    await expect(crearCuenta(nueva)).resolves.toBe("Ya existe una cuenta con ese correo.");
    expect(usuarios.cambiarPerfil).not.toHaveBeenCalled();
  });

  it("si no puede asignar el rol, dice que la cuenta quedó como consultor", async () => {
    vi.mocked(usuarios.cambiarPerfil).mockResolvedValue("servicio");
    await expect(crearCuenta(nueva)).resolves.toContain("como consultor");
  });
});

describe("cambiarCuenta", () => {
  it("guarda el rol o el estado", async () => {
    await expect(cambiarCuenta({ id: ID, rol: "consultor" })).resolves.toBeNull();
    await expect(cambiarCuenta({ id: ID, activo: false })).resolves.toBeNull();
    expect(usuarios.cambiarPerfil).toHaveBeenNthCalledWith(1, ID, { rol: "consultor" });
    expect(usuarios.cambiarPerfil).toHaveBeenNthCalledWith(2, ID, { activo: false });
  });

  it("explica que debe quedar un administrador", async () => {
    vi.mocked(usuarios.cambiarPerfil).mockResolvedValue("ultimo_administrador");
    await expect(cambiarCuenta({ id: ID, rol: "consultor" })).resolves.toContain(
      "al menos un administrador activo",
    );
  });

  it("no dice «guardado» si no cambió ninguna cuenta", async () => {
    vi.mocked(usuarios.cambiarPerfil).mockResolvedValue("no_encontrado");
    await expect(cambiarCuenta({ id: ID, activo: true })).resolves.toContain("No se encontró");
  });

  it.each([
    { id: "otro", activo: true },
    { id: ID, rol: "dueño" },
    { id: ID, rol: "consultor", activo: true },
    { id: ID, correo: "x@ejemplo.test" },
  ])("rechaza %o", async (datos) => {
    await expect(cambiarCuenta(datos)).resolves.toBe("Los datos enviados no son válidos.");
    expect(usuarios.cambiarPerfil).not.toHaveBeenCalled();
  });
});
