import { beforeEach, describe, expect, it, vi } from "vitest";
import * as evidencias from "@/repositories/evidencias";
import * as usuarios from "@/repositories/usuarios";
import { agregarEnlace, eliminarEvidencia } from "@/services/evidencias";

vi.mock("@/repositories/evidencias", () => ({
  crear: vi.fn(),
  eliminar: vi.fn(),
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

const RESPUESTA = "70000000-0000-4000-a000-000000000009";
const EVIDENCIA = "80000000-0000-4000-a000-000000000009";
const enlace = { respuestaId: RESPUESTA, url: " https://example.com/plan.pdf ", descripcion: " Plan aprobado " };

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
  vi.mocked(evidencias.crear).mockResolvedValue(null);
  vi.mocked(evidencias.eliminar).mockResolvedValue({ tipo: "enlace", ruta: "https://example.com" });
});

describe("agregarEnlace", () => {
  it("guarda el enlace normalizado", async () => {
    await expect(agregarEnlace(enlace)).resolves.toBeNull();
    expect(evidencias.crear).toHaveBeenCalledWith({
      respuesta_id: RESPUESTA,
      tipo: "enlace",
      ruta: "https://example.com/plan.pdf",
      descripcion: "Plan aprobado",
    });
  });

  it.each(["javascript:alert(1)", "ftp://example.com/a", "example.com", "", "http://"])(
    "rechaza «%s»: solo http(s)",
    async (url) => {
      await expect(agregarEnlace({ ...enlace, url })).resolves.toContain("http:// o https://");
      expect(evidencias.crear).not.toHaveBeenCalled();
    },
  );

  it("el consultor no agrega evidencias", async () => {
    conRol("consultor");
    await expect(agregarEnlace(enlace)).rejects.toThrow("redirect:/sin-permiso");
    expect(evidencias.crear).not.toHaveBeenCalled();
  });

  it("traduce el rechazo de la base", async () => {
    vi.mocked(evidencias.crear).mockResolvedValue("sin_respuesta");
    await expect(agregarEnlace(enlace)).resolves.toContain("ya no existe");
  });
});

describe("eliminarEvidencia", () => {
  it("quita la evidencia", async () => {
    await expect(eliminarEvidencia(EVIDENCIA)).resolves.toBeNull();
    expect(evidencias.eliminar).toHaveBeenCalledWith(EVIDENCIA);
  });

  it("avisa si no había nada que quitar", async () => {
    vi.mocked(evidencias.eliminar).mockResolvedValue(null);
    await expect(eliminarEvidencia(EVIDENCIA)).resolves.toContain("No se encontró");
  });

  it("un id manipulado no llega a la base", async () => {
    await expect(eliminarEvidencia("1;drop")).resolves.toContain("No se encontró");
    expect(evidencias.eliminar).not.toHaveBeenCalled();
  });
});
