import { beforeEach, describe, expect, it, vi } from "vitest";
import * as usuarios from "@/repositories/usuarios";
import { getUsuarioActual, iniciarSesion, requireRol } from "@/services/auth";

vi.mock("@/repositories/usuarios", () => ({
  idDeLaSesion: vi.fn(),
  buscarPerfil: vi.fn(),
  autenticar: vi.fn(),
  salir: vi.fn(),
}));
// redirect() de Next interrumpe la ejecución lanzando un error.
vi.mock("next/navigation", () => ({
  redirect: (ruta: string) => {
    throw new Error(`redirect:${ruta}`);
  },
}));

const perfil = { id: "u1", nombre: "Ana", correo: "ana@ejemplo.test", rol: "evaluador", activo: true };
const acceso = { correo: "ana@ejemplo.test", clave: "secreta" };

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(usuarios.idDeLaSesion).mockResolvedValue("u1");
  vi.mocked(usuarios.buscarPerfil).mockResolvedValue(perfil);
  vi.mocked(usuarios.autenticar).mockResolvedValue({ id: "u1" });
});

describe("getUsuarioActual", () => {
  it("devuelve el usuario con sesión, sin el campo activo", async () => {
    await expect(getUsuarioActual()).resolves.toEqual({
      id: "u1",
      nombre: "Ana",
      correo: "ana@ejemplo.test",
      rol: "evaluador",
    });
  });

  it("devuelve null sin sesión", async () => {
    vi.mocked(usuarios.idDeLaSesion).mockResolvedValue(null);
    await expect(getUsuarioActual()).resolves.toBeNull();
  });

  it("devuelve null si la cuenta está desactivada", async () => {
    vi.mocked(usuarios.buscarPerfil).mockResolvedValue({ ...perfil, activo: false });
    await expect(getUsuarioActual()).resolves.toBeNull();
  });
});

describe("requireRol", () => {
  it("deja pasar un rol permitido y cualquier rol si no se indica ninguno", async () => {
    await expect(requireRol("administrador", "evaluador")).resolves.toMatchObject({ id: "u1" });
    await expect(requireRol()).resolves.toMatchObject({ id: "u1" });
  });

  it("envía a /sin-permiso un rol no permitido", async () => {
    await expect(requireRol("administrador")).rejects.toThrow("redirect:/sin-permiso");
  });

  it("envía a /login si no hay sesión", async () => {
    vi.mocked(usuarios.idDeLaSesion).mockResolvedValue(null);
    await expect(requireRol()).rejects.toThrow("redirect:/login");
  });
});

describe("iniciarSesion", () => {
  it("devuelve null cuando las credenciales son correctas", async () => {
    await expect(iniciarSesion(acceso)).resolves.toBeNull();
  });

  it("no consulta al servidor si el correo no es válido", async () => {
    await expect(iniciarSesion({ correo: "ana", clave: "x" })).resolves.toContain("correo válido");
    expect(usuarios.autenticar).not.toHaveBeenCalled();
  });

  it("explica que las credenciales son incorrectas", async () => {
    vi.mocked(usuarios.autenticar).mockResolvedValue({ fallo: "credenciales" });
    await expect(iniciarSesion(acceso)).resolves.toBe("Correo o contraseña incorrectos.");
  });

  it("no confunde una caída del servicio con una contraseña mala", async () => {
    vi.mocked(usuarios.autenticar).mockResolvedValue({ fallo: "servicio" });
    await expect(iniciarSesion(acceso)).resolves.toContain("Inténtalo de nuevo");
  });

  it("cierra la sesión recién abierta si la cuenta está desactivada", async () => {
    vi.mocked(usuarios.buscarPerfil).mockResolvedValue({ ...perfil, activo: false });
    await expect(iniciarSesion(acceso)).resolves.toContain("desactivada");
    expect(usuarios.salir).toHaveBeenCalled();
  });
});
