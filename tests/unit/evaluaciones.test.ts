import { beforeEach, describe, expect, it, vi } from "vitest";
import type { NormaConApartados } from "@/domain/contenido";
import * as evaluaciones from "@/repositories/evaluaciones";
import * as usuarios from "@/repositories/usuarios";
import { obtenerNorma } from "@/services/contenido";
import { abrirEvaluacion, obtenerEvaluacion } from "@/services/evaluaciones";
import { obtenerOrganizacion, organizacionActiva, type Organizacion } from "@/services/organizaciones";

vi.mock("@/repositories/evaluaciones", () => ({
  buscar: vi.fn(),
  buscarAbierta: vi.fn(),
  crear: vi.fn(),
}));
vi.mock("@/repositories/usuarios", () => ({
  idDeLaSesion: vi.fn(),
  buscarPerfil: vi.fn(),
  salir: vi.fn(),
}));
vi.mock("@/services/contenido", () => ({
  obtenerNorma: vi.fn(),
}));
vi.mock("@/services/organizaciones", () => ({
  organizacionActiva: vi.fn(),
  obtenerOrganizacion: vi.fn(),
}));
// redirect() de Next interrumpe la ejecución lanzando un error.
vi.mock("next/navigation", () => ({
  redirect: (ruta: string) => {
    throw new Error(`redirect:${ruta}`);
  },
}));

const EVALUACION = "60000000-0000-4000-a000-000000000009";
const NUEVA = "60000000-0000-4000-a000-000000000010";
const norma = { id: "n1", slug: "29110-5-1-2", codigo: "ISO/IEC 29110-5-1-2", apartados: [] } as unknown as NormaConApartados;
const organizacion = { id: "o1", nombre: "Equipo Ágil" } as Organizacion;
const otra = { id: "o2", nombre: "Otra" } as Organizacion;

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
  vi.mocked(obtenerNorma).mockResolvedValue(norma);
  vi.mocked(organizacionActiva).mockResolvedValue(organizacion);
  vi.mocked(obtenerOrganizacion).mockResolvedValue(otra);
  vi.mocked(evaluaciones.buscarAbierta).mockResolvedValue(null);
  vi.mocked(evaluaciones.crear).mockResolvedValue(NUEVA);
});

describe("abrirEvaluacion (botón «Evaluar»)", () => {
  it("el consultor no evalúa", async () => {
    conRol("consultor");
    await expect(abrirEvaluacion("29110-5-1-2")).rejects.toThrow("redirect:/sin-permiso");
    expect(evaluaciones.crear).not.toHaveBeenCalled();
  });

  it("reutiliza la evaluación abierta de la organización activa", async () => {
    vi.mocked(evaluaciones.buscarAbierta).mockResolvedValue(EVALUACION);
    await expect(abrirEvaluacion("29110-5-1-2")).resolves.toEqual({ evaluacionId: EVALUACION });
    expect(evaluaciones.buscarAbierta).toHaveBeenCalledWith("o1", "n1");
    expect(evaluaciones.crear).not.toHaveBeenCalled();
  });

  it("si no hay una abierta, la crea", async () => {
    await expect(abrirEvaluacion("29110-5-1-2")).resolves.toEqual({ evaluacionId: NUEVA });
    expect(evaluaciones.crear).toHaveBeenCalledWith("o1", "n1");
  });

  it("sin organización activa pide elegirla", async () => {
    vi.mocked(organizacionActiva).mockResolvedValue(null);
    await expect(abrirEvaluacion("29110-5-1-2")).resolves.toEqual({
      falta: "organizacion",
      slug: "29110-5-1-2",
    });
    expect(evaluaciones.crear).not.toHaveBeenCalled();
  });

  it("con una organización indicada no usa la activa", async () => {
    await abrirEvaluacion("29110-5-1-2", "o2");
    expect(obtenerOrganizacion).toHaveBeenCalledWith("o2");
    expect(organizacionActiva).not.toHaveBeenCalled();
    expect(evaluaciones.crear).toHaveBeenCalledWith("o2", "n1");
  });

  it.each([undefined, "", "../admin", "29110 5"])("una norma inválida (%o) no llega a la base", async (slug) => {
    await expect(abrirEvaluacion(slug)).resolves.toEqual({ falta: "norma" });
    expect(obtenerNorma).not.toHaveBeenCalled();
  });

  it("una norma que no existe no crea nada", async () => {
    vi.mocked(obtenerNorma).mockResolvedValue(null);
    await expect(abrirEvaluacion("29110-9-9")).resolves.toEqual({ falta: "norma" });
    expect(evaluaciones.crear).not.toHaveBeenCalled();
  });
});

describe("obtenerEvaluacion", () => {
  it("con un id que no es uuid devuelve null sin consultar", async () => {
    await expect(obtenerEvaluacion("nueva")).resolves.toBeNull();
    expect(evaluaciones.buscar).not.toHaveBeenCalled();
  });

  it("une la evaluación con la lista de verificación de su norma", async () => {
    vi.mocked(evaluaciones.buscar).mockResolvedValue({
      id: EVALUACION,
      fecha: "2026-12-06",
      porcentaje: 0,
      estado: "No iniciado",
      cerrada: false,
      organizaciones: { id: "o1", nombre: "Equipo Ágil" },
      normas: { slug: "29110-5-1-2" },
      usuarios: { nombre: "Eva" },
    });
    await expect(obtenerEvaluacion(EVALUACION)).resolves.toMatchObject({
      id: EVALUACION,
      organizacion: { id: "o1", nombre: "Equipo Ágil" },
      norma: { slug: "29110-5-1-2" },
      evaluador: "Eva",
    });
    expect(obtenerNorma).toHaveBeenCalledWith("29110-5-1-2");
  });

  it("si no existe devuelve null", async () => {
    vi.mocked(evaluaciones.buscar).mockResolvedValue(null);
    await expect(obtenerEvaluacion(EVALUACION)).resolves.toBeNull();
  });
});
