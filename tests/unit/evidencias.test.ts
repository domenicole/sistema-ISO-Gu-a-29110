import { beforeEach, describe, expect, it, vi } from "vitest";
import * as evidencias from "@/repositories/evidencias";
import * as usuarios from "@/repositories/usuarios";
import { agregarEnlace, eliminarEvidencia, prepararSubida, registrarArchivo, urlDeEvidencia } from "@/services/evidencias";

vi.mock("@/repositories/evidencias", () => ({
  crear: vi.fn(),
  buscar: vi.fn(),
  eliminar: vi.fn(),
  firmarSubida: vi.fn(),
  firmarDescarga: vi.fn(),
  quitarArchivo: vi.fn(),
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
  vi.mocked(evidencias.firmarSubida).mockResolvedValue("http://127.0.0.1:54321/storage/v1/object/upload/sign/x");
  vi.mocked(evidencias.firmarDescarga).mockResolvedValue("http://127.0.0.1:54321/storage/v1/object/sign/x");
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

  it("en una evaluación cerrada avisa que es de solo lectura", async () => {
    vi.mocked(evidencias.crear).mockResolvedValue("cerrada");
    await expect(agregarEnlace(enlace)).resolves.toContain("está cerrada");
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

  it("al quitar un archivo lo borra también del bucket", async () => {
    vi.mocked(evidencias.eliminar).mockResolvedValue({ tipo: "archivo", ruta: "r/acta.pdf" });
    await eliminarEvidencia(EVIDENCIA);
    expect(evidencias.quitarArchivo).toHaveBeenCalledWith("r/acta.pdf");
  });

  it("al quitar un enlace no toca el bucket", async () => {
    await eliminarEvidencia(EVIDENCIA);
    expect(evidencias.quitarArchivo).not.toHaveBeenCalled();
  });

  it("en una evaluación cerrada no quita nada", async () => {
    vi.mocked(evidencias.eliminar).mockResolvedValue("cerrada");
    await expect(eliminarEvidencia(EVIDENCIA)).resolves.toContain("está cerrada");
    expect(evidencias.quitarArchivo).not.toHaveBeenCalled();
  });
});

describe("prepararSubida (URL firmada)", () => {
  const archivo = { respuestaId: RESPUESTA, nombre: "Acta de inicio.pdf", bytes: 1000 };

  it("firma una ruta propia de la respuesta con un nombre seguro", async () => {
    const subida = await prepararSubida(archivo);
    expect(subida).toMatchObject({ url: expect.stringContaining("/upload/sign/") });
    const ruta = (subida as { ruta: string }).ruta;
    expect(ruta).toMatch(new RegExp(`^${RESPUESTA}/[0-9a-f-]{36}-Acta-de-inicio\\.pdf$`));
    expect(evidencias.firmarSubida).toHaveBeenCalledWith(ruta);
  });

  it.each([
    [{ bytes: 5 * 1024 * 1024 + 1 }, "5 MB"],
    [{ nombre: "pagina.html" }, "Tipo de archivo no permitido"],
    [{ bytes: 0 }, "vacío"],
  ])("rechaza %o sin pedir la URL", async (cambios, mensaje) => {
    await expect(prepararSubida({ ...archivo, ...cambios })).resolves.toEqual({
      error: expect.stringContaining(mensaje),
    });
    expect(evidencias.firmarSubida).not.toHaveBeenCalled();
  });

  it("el consultor no sube archivos", async () => {
    conRol("consultor");
    await expect(prepararSubida(archivo)).rejects.toThrow("redirect:/sin-permiso");
  });
});

describe("registrarArchivo", () => {
  const ruta = `${RESPUESTA}/0b7c1f3e-2a4d-4c55-9f00-1234567890ab-acta.pdf`;

  it("registra el archivo subido", async () => {
    await expect(registrarArchivo({ respuestaId: RESPUESTA, ruta, descripcion: "Acta" })).resolves.toBeNull();
    expect(evidencias.crear).toHaveBeenCalledWith({ respuesta_id: RESPUESTA, tipo: "archivo", ruta, descripcion: "Acta" });
  });

  it.each([
    "otra-respuesta/0b7c1f3e-2a4d-4c55-9f00-1234567890ab-acta.pdf",
    `${RESPUESTA}/../../acta.pdf`,
    `${RESPUESTA}/acta.pdf`,
  ])("no registra rutas ajenas: %s", async (otra) => {
    await expect(registrarArchivo({ respuestaId: RESPUESTA, ruta: otra, descripcion: "" })).resolves.toContain(
      "no es válido",
    );
    expect(evidencias.crear).not.toHaveBeenCalled();
  });

  it("si la base no lo registra, borra el archivo subido", async () => {
    vi.mocked(evidencias.crear).mockResolvedValue("sin_respuesta");
    await expect(registrarArchivo({ respuestaId: RESPUESTA, ruta, descripcion: "" })).resolves.toContain("ya no existe");
    expect(evidencias.quitarArchivo).toHaveBeenCalledWith(ruta);
  });
});

describe("urlDeEvidencia", () => {
  it("un enlace lleva a su URL", async () => {
    vi.mocked(evidencias.buscar).mockResolvedValue({ tipo: "enlace", ruta: "https://example.com/plan" });
    await expect(urlDeEvidencia(EVIDENCIA)).resolves.toBe("https://example.com/plan");
  });

  it("un archivo se abre con una URL firmada de 60 segundos", async () => {
    vi.mocked(evidencias.buscar).mockResolvedValue({ tipo: "archivo", ruta: "r/acta.pdf" });
    await expect(urlDeEvidencia(EVIDENCIA)).resolves.toContain("/object/sign/");
    expect(evidencias.firmarDescarga).toHaveBeenCalledWith("r/acta.pdf", 60);
  });

  it("lo que no existe devuelve null", async () => {
    vi.mocked(evidencias.buscar).mockResolvedValue(null);
    await expect(urlDeEvidencia(EVIDENCIA)).resolves.toBeNull();
    await expect(urlDeEvidencia("x")).resolves.toBeNull();
  });

  it("exige sesión", async () => {
    vi.mocked(usuarios.idDeLaSesion).mockResolvedValue(null);
    await expect(urlDeEvidencia(EVIDENCIA)).rejects.toThrow("redirect:/login");
  });
});
