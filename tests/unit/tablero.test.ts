import { beforeEach, describe, expect, it, vi } from "vitest";
import type { NormaConApartados } from "@/domain/contenido";
import * as tablero from "@/repositories/tablero";
import * as usuarios from "@/repositories/usuarios";
import { listarNormasConApartados } from "@/services/contenido";
import { listarOrganizaciones, obtenerOrganizacion, type Organizacion } from "@/services/organizaciones";
import { resumenOrganizaciones, tableroDeOrganizacion } from "@/services/tablero";

vi.mock("@/repositories/tablero", () => ({ listarEvaluaciones: vi.fn() }));
vi.mock("@/repositories/usuarios", () => ({ idDeLaSesion: vi.fn(), buscarPerfil: vi.fn(), salir: vi.fn() }));
vi.mock("@/services/contenido", () => ({ listarNormasConApartados: vi.fn() }));
vi.mock("@/services/organizaciones", () => ({ listarOrganizaciones: vi.fn(), obtenerOrganizacion: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: (ruta: string) => {
    throw new Error(`redirect:${ruta}`);
  },
}));

type FilaEvaluacion = Awaited<ReturnType<typeof tablero.listarEvaluaciones>>[number];

const ORG = "50000000-0000-4000-a000-000000000001";
const OTRA = "50000000-0000-4000-a000-000000000002";

/** Norma como la de supabase/seed.sql: 2 apartados (procesos) de 3 ítems. */
const ejemplo = {
  id: "n1",
  slug: "ejemplo",
  codigo: "EJ-1",
  titulo: "Norma de ejemplo",
  tipo: "Guías",
  apartados: [
    { proceso: "Gestión de ejemplo", items: [{ id: "i1" }, { id: "i2" }, { id: "i3" }] },
    { proceso: "Implementación de ejemplo", items: [{ id: "i4" }, { id: "i5" }, { id: "i6" }] },
  ],
} as unknown as NormaConApartados;
const sinEvaluar = {
  id: "n2",
  slug: "otra",
  codigo: "EJ-2",
  titulo: "Norma sin evaluar",
  tipo: "Guías",
  apartados: [{ proceso: "Único", items: [{ id: "j1" }, { id: "j2" }] }],
} as unknown as NormaConApartados;

function evaluacion(datos: Partial<FilaEvaluacion> & Pick<FilaEvaluacion, "respuestas">): FilaEvaluacion {
  return {
    id: "e1",
    organizacion_id: ORG,
    norma_id: "n1",
    fecha: "2026-12-06",
    cerrada: false,
    usuarios: { nombre: "Eva" },
    ...datos,
  };
}

const respuesta = (item_id: string, valor: string, evidencias = 0, accion_mejora = "") => ({
  item_id,
  valor,
  responsable: "Persona de ejemplo",
  accion_mejora,
  evidencias: [{ count: evidencias }],
});

/** Las respuestas del seed: C, C, P, NC, NA y una sin responder; solo la primera C tiene evidencia. */
const delSeed = evaluacion({
  respuestas: [
    respuesta("i1", "C", 1),
    respuesta("i2", "C"),
    respuesta("i3", "P", 0, "Completar el producto"),
    respuesta("i4", "NC"),
    respuesta("i5", "NA"),
  ],
});

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(usuarios.idDeLaSesion).mockResolvedValue("u1");
  vi.mocked(usuarios.buscarPerfil).mockResolvedValue({
    id: "u1",
    nombre: "Consulta",
    correo: "consulta@ejemplo.test",
    rol: "consultor",
    activo: true,
  });
  vi.mocked(listarNormasConApartados).mockResolvedValue([ejemplo, sinEvaluar]);
  vi.mocked(obtenerOrganizacion).mockResolvedValue({ id: ORG, nombre: "Organización de ejemplo" } as Organizacion);
  vi.mocked(tablero.listarEvaluaciones).mockResolvedValue([delSeed]);
});

describe("tableroDeOrganizacion (M5, RF-09)", () => {
  it("con los datos de desarrollo da lo mismo que el cálculo a mano: (2 + 0,5) / (6 − 1) = 50 %", async () => {
    const resultado = await tableroDeOrganizacion(ORG);

    expect(resultado?.normas[0]).toMatchObject({
      norma: { slug: "ejemplo" },
      evaluacion: { id: "e1", evaluador: "Eva", cerrada: false },
      resultado: { porcentaje: 50, estado: "En progreso", c: 2, p: 1, nc: 1, na: 1, sinResponder: 1 },
      cumpleSinEvidencia: 1,
    });
    expect(tablero.listarEvaluaciones).toHaveBeenCalledWith(ORG);
  });

  it("avance por proceso igual al cálculo a mano: Gestión 2,5 / 3 = 83,33 %; Implementación 0 / 2 = 0 %", async () => {
    const resultado = await tableroDeOrganizacion(ORG);

    expect(resultado?.normas[0].procesos).toEqual([
      {
        proceso: "Gestión de ejemplo",
        resultado: expect.objectContaining({ porcentaje: 83.33, estado: "Casi conforme" }),
      },
      {
        proceso: "Implementación de ejemplo",
        resultado: expect.objectContaining({ porcentaje: 0, estado: "En inicio" }),
      },
    ]);
  });

  it("una norma sin evaluación aparece como «No iniciado» y no cuenta en el global", async () => {
    const resultado = await tableroDeOrganizacion(ORG);

    expect(resultado?.normas[1]).toMatchObject({
      evaluacion: null,
      resultado: { porcentaje: 0, estado: "No iniciado", sinResponder: 2 },
    });
    expect(resultado).toMatchObject({
      normasEvaluadas: 1,
      totalNormas: 2,
      resultado: { porcentaje: 50, estado: "En progreso" },
    });
  });

  it("usa la última evaluación de cada norma (la lista llega de la más reciente a la más antigua)", async () => {
    const reciente = evaluacion({ id: "e2", respuestas: [respuesta("i1", "C")] });
    vi.mocked(tablero.listarEvaluaciones).mockResolvedValue([reciente, delSeed]);

    const resultado = await tableroDeOrganizacion(ORG);
    expect(resultado?.normas[0].evaluacion?.id).toBe("e2");
    expect(resultado?.normas[0].resultado.c).toBe(1);
  });

  it("compara la evolución de la norma, de la más antigua a la más reciente (RF-14)", async () => {
    const reciente = evaluacion({
      id: "e2",
      fecha: "2026-12-07",
      respuestas: ["i1", "i2", "i3", "i4", "i6"].map((item) => respuesta(item, "C")).concat(respuesta("i5", "NA")),
    });
    vi.mocked(tablero.listarEvaluaciones).mockResolvedValue([reciente, { ...delSeed, cerrada: true }]);

    const [norma, sinEvaluar] = (await tableroDeOrganizacion(ORG))!.normas;

    expect(norma.evolucion).toEqual([
      expect.objectContaining({
        id: "e1",
        cerrada: true,
        diferencia: null,
        resultado: expect.objectContaining({ porcentaje: 50 }),
      }),
      expect.objectContaining({
        id: "e2",
        fecha: "2026-12-07",
        diferencia: 50,
        resultado: expect.objectContaining({ estado: "Conforme" }),
      }),
    ]);
    expect(sinEvaluar.evolucion).toEqual([]);
  });

  it("lista las brechas (NC y P) de la última evaluación, en el orden de la lista", async () => {
    const [norma] = (await tableroDeOrganizacion(ORG))!.normas;

    expect(norma.brechas).toEqual([
      expect.objectContaining({
        evaluacionId: "e1",
        proceso: "Gestión de ejemplo",
        item: expect.objectContaining({ id: "i3" }),
        valor: "P",
        accionMejora: "Completar el producto",
      }),
      expect.objectContaining({ proceso: "Implementación de ejemplo", valor: "NC", accionMejora: "" }),
    ]);
  });

  it("todos los roles lo consultan, también el consultor", async () => {
    await expect(tableroDeOrganizacion(ORG)).resolves.not.toBeNull();
  });

  it("sin sesión lleva a iniciar sesión", async () => {
    vi.mocked(usuarios.idDeLaSesion).mockResolvedValue(null);
    await expect(tableroDeOrganizacion(ORG)).rejects.toThrow("redirect:/login");
  });

  it("un id inválido o una organización que no existe devuelven null sin consultar", async () => {
    await expect(tableroDeOrganizacion("no-es-uuid")).resolves.toBeNull();
    expect(tablero.listarEvaluaciones).not.toHaveBeenCalled();

    vi.mocked(obtenerOrganizacion).mockResolvedValue(null);
    await expect(tableroDeOrganizacion(OTRA)).resolves.toBeNull();
  });
});

describe("resumenOrganizaciones (portada del tablero)", () => {
  it("calcula cada organización solo con sus evaluaciones", async () => {
    vi.mocked(listarOrganizaciones).mockResolvedValue([
      { id: ORG, nombre: "Organización de ejemplo" },
      { id: OTRA, nombre: "Sin evaluaciones" },
    ] as Organizacion[]);
    const deOtra = evaluacion({
      id: "e3",
      organizacion_id: OTRA,
      norma_id: "n2",
      respuestas: [respuesta("j1", "C"), respuesta("j2", "C")],
    });
    vi.mocked(tablero.listarEvaluaciones).mockResolvedValue([delSeed, deOtra]);

    const resumen = await resumenOrganizaciones();

    expect(tablero.listarEvaluaciones).toHaveBeenCalledWith();
    expect(resumen).toEqual([
      expect.objectContaining({
        organizacion: { id: ORG, nombre: "Organización de ejemplo" },
        normasEvaluadas: 1,
        resultado: expect.objectContaining({ porcentaje: 50, estado: "En progreso" }),
      }),
      expect.objectContaining({
        organizacion: { id: OTRA, nombre: "Sin evaluaciones" },
        normasEvaluadas: 1,
        resultado: expect.objectContaining({ porcentaje: 100, estado: "Conforme" }),
      }),
    ]);
  });

  it("una organización sin evaluaciones queda en «No iniciado»", async () => {
    vi.mocked(listarOrganizaciones).mockResolvedValue([{ id: OTRA, nombre: "Nueva" }] as Organizacion[]);
    const [nueva] = await resumenOrganizaciones();
    expect(nueva).toMatchObject({ normasEvaluadas: 0, totalNormas: 2, resultado: { estado: "No iniciado" } });
  });
});
