import { beforeEach, describe, expect, it, vi } from "vitest";
import type { NormaConApartados } from "@/domain/contenido";
import * as evaluaciones from "@/repositories/evaluaciones";
import * as usuarios from "@/repositories/usuarios";
import { obtenerNorma } from "@/services/contenido";
import {
  abrirEvaluacion,
  cerrarEvaluacion,
  guardarDetalle,
  historialDeOrganizacion,
  nuevaDesdeAnterior,
  obtenerEvaluacion,
  responderItem,
} from "@/services/evaluaciones";
import { obtenerOrganizacion, organizacionActiva, type Organizacion } from "@/services/organizaciones";

vi.mock("@/repositories/evaluaciones", () => ({
  buscar: vi.fn(),
  listarDeOrganizacion: vi.fn(),
  buscarAbierta: vi.fn(),
  crear: vi.fn(),
  responder: vi.fn(),
  buscarParaCalcular: vi.fn(),
  guardarResultado: vi.fn(),
  guardarDetalle: vi.fn(),
  cerrar: vi.fn(),
  buscarParaCopiar: vi.fn(),
  copiar: vi.fn(),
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
const ITEM = "40000000-0000-4000-a000-000000000001";
// Lista de 4 ítems en dos procesos.
const norma = {
  id: "n1",
  slug: "29110-5-1-2",
  codigo: "ISO/IEC 29110-5-1-2",
  apartados: [
    { proceso: "Gestión del Proyecto", items: [{ id: "i1" }, { id: "i2" }] },
    { proceso: "Implementación de Software", items: [{ id: "i3" }, { id: "i4" }] },
  ],
} as unknown as NormaConApartados;
// C, P, NA y un ítem sin responder: (1 + 0,5) / (4 − 1) = 50 %. La respuesta a un ítem
// que ya no está en la lista no cuenta.
const PARA_CALCULAR = {
  normas: { slug: "29110-5-1-2" },
  respuestas: [
    { item_id: "i1", valor: "C" },
    { item_id: "i2", valor: "P" },
    { item_id: "i3", valor: "NA" },
    { item_id: "retirado", valor: "NC" },
  ],
};
const RESULTADO = { porcentaje: 50, estado: "En progreso" };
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
  vi.mocked(evaluaciones.responder).mockResolvedValue(null);
  vi.mocked(evaluaciones.buscarParaCalcular).mockResolvedValue(PARA_CALCULAR);
  vi.mocked(evaluaciones.guardarDetalle).mockResolvedValue(null);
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
      respuestas: [
        {
          id: "r1",
          item_id: ITEM,
          valor: "P",
          observacion: "",
          responsable: "Ana",
          fecha: null,
          accion_mejora: "Completar",
          evidencias: [
            { id: "ev2", tipo: "archivo", ruta: "e/acta.pdf", descripcion: "", creado_en: "2026-12-06T12:00:00Z" },
            { id: "ev1", tipo: "enlace", ruta: "https://example.com", descripcion: "Plan", creado_en: "2026-12-06T10:00:00Z" },
          ],
        },
      ],
    });
    await expect(obtenerEvaluacion(EVALUACION)).resolves.toMatchObject({
      id: EVALUACION,
      organizacion: { id: "o1", nombre: "Equipo Ágil" },
      norma: { slug: "29110-5-1-2" },
      evaluador: "Eva",
      respuestas: {
        [ITEM]: {
          id: "r1",
          valor: "P",
          responsable: "Ana",
          fecha: null,
          accionMejora: "Completar",
          evidencias: [
            { id: "ev1", tipo: "enlace", ruta: "https://example.com", descripcion: "Plan" },
            { id: "ev2", tipo: "archivo", ruta: "e/acta.pdf", descripcion: "" },
          ],
        },
      },
    });
    expect(obtenerNorma).toHaveBeenCalledWith("29110-5-1-2");
  });

  it("si no existe devuelve null", async () => {
    vi.mocked(evaluaciones.buscar).mockResolvedValue(null);
    await expect(obtenerEvaluacion(EVALUACION)).resolves.toBeNull();
  });
});

describe("responderItem (un clic por opción)", () => {
  const datos = { evaluacionId: EVALUACION, itemId: ITEM, valor: "C" };

  it.each(["C", "P", "NC", "NA"])("guarda %s", async (valor) => {
    await expect(responderItem({ ...datos, valor })).resolves.toBeNull();
    expect(evaluaciones.responder).toHaveBeenCalledWith(EVALUACION, ITEM, valor);
  });

  it("recalcula y guarda el porcentaje y el estado con la lista vigente (RF-09, RF-10)", async () => {
    await responderItem(datos);
    expect(evaluaciones.buscarParaCalcular).toHaveBeenCalledWith(EVALUACION);
    expect(obtenerNorma).toHaveBeenCalledWith("29110-5-1-2");
    expect(evaluaciones.guardarResultado).toHaveBeenCalledWith(EVALUACION, RESULTADO);
  });

  it("sin respuestas válidas para la lista queda «No iniciado»", async () => {
    vi.mocked(evaluaciones.buscarParaCalcular).mockResolvedValue({ ...PARA_CALCULAR, respuestas: [] });
    await responderItem(datos);
    expect(evaluaciones.guardarResultado).toHaveBeenCalledWith(EVALUACION, { porcentaje: 0, estado: "No iniciado" });
  });

  it("si la evaluación ya no existe no guarda ningún resultado", async () => {
    vi.mocked(evaluaciones.buscarParaCalcular).mockResolvedValue(null);
    await expect(responderItem(datos)).resolves.toBeNull();
    expect(evaluaciones.guardarResultado).not.toHaveBeenCalled();
  });

  it("el consultor no responde", async () => {
    conRol("consultor");
    await expect(responderItem(datos)).rejects.toThrow("redirect:/sin-permiso");
    expect(evaluaciones.responder).not.toHaveBeenCalled();
  });

  it.each([{ valor: "SI" }, { valor: null }, { itemId: "x" }, { evaluacionId: undefined }])(
    "rechaza %o sin llegar a la base",
    async (cambios) => {
      await expect(responderItem({ ...datos, ...cambios })).resolves.toContain("no es válida");
      expect(evaluaciones.responder).not.toHaveBeenCalled();
    },
  );

  it.each([
    ["sin_permiso", "Tu rol no permite"],
    ["item_ajeno", "no pertenece a la norma"],
    ["cerrada", "está cerrada"],
    ["servicio", "No se pudo guardar"],
  ] as const)("traduce el fallo %s y no recalcula", async (fallo, mensaje) => {
    vi.mocked(evaluaciones.responder).mockResolvedValue(fallo);
    await expect(responderItem(datos)).resolves.toContain(mensaje);
    expect(evaluaciones.guardarResultado).not.toHaveBeenCalled();
  });
});

describe("guardarDetalle", () => {
  const RESPUESTA = "70000000-0000-4000-a000-000000000009";
  const datos = {
    respuestaId: RESPUESTA,
    observacion: " Falta firmar ",
    responsable: " Ana ",
    fecha: "2026-12-07",
    accionMejora: "Pedir la firma al cliente",
  };

  it("normaliza y guarda", async () => {
    await expect(guardarDetalle(datos)).resolves.toBeNull();
    expect(evaluaciones.guardarDetalle).toHaveBeenCalledWith(RESPUESTA, {
      observacion: "Falta firmar",
      responsable: "Ana",
      fecha: "2026-12-07",
      accion_mejora: "Pedir la firma al cliente",
    });
  });

  it("una fecha vacía se guarda como null", async () => {
    await guardarDetalle({ ...datos, fecha: "" });
    expect(evaluaciones.guardarDetalle).toHaveBeenCalledWith(RESPUESTA, expect.objectContaining({ fecha: null }));
  });

  it.each([
    [{ fecha: "07/12/2026" }, "fecha válida"],
    [{ responsable: "x".repeat(121) }, "hasta 120"],
    [{ observacion: "x".repeat(2001) }, "hasta 2000"],
    [{ respuestaId: "r1" }, "no es válida"],
  ])("rechaza %o sin llegar a la base", async (cambios, mensaje) => {
    await expect(guardarDetalle({ ...datos, ...cambios })).resolves.toContain(mensaje);
    expect(evaluaciones.guardarDetalle).not.toHaveBeenCalled();
  });

  it("el consultor no guarda", async () => {
    conRol("consultor");
    await expect(guardarDetalle(datos)).rejects.toThrow("redirect:/sin-permiso");
  });

  it("avisa si no cambió ninguna fila", async () => {
    vi.mocked(evaluaciones.guardarDetalle).mockResolvedValue("no_encontrado");
    await expect(guardarDetalle(datos)).resolves.toContain("No se encontró la respuesta");
  });

  it("en una evaluación cerrada avisa que es de solo lectura", async () => {
    vi.mocked(evaluaciones.guardarDetalle).mockResolvedValue("cerrada");
    await expect(guardarDetalle(datos)).resolves.toContain("está cerrada");
  });
});

describe("historialDeOrganizacion (RF-14)", () => {
  const ORGANIZACION = "50000000-0000-4000-a000-000000000001";
  const fila = (id: string, slug: string, orden: number, cerrada: boolean) => ({
    id,
    fecha: "2026-12-06",
    porcentaje: 50,
    estado: "En progreso",
    cerrada,
    normas: { slug, codigo: `ISO/IEC ${slug}`, titulo: `Norma ${slug}`, orden },
    usuarios: { nombre: "Eva" },
  });

  it("agrupa por norma en el orden de la biblioteca y conserva el orden de las fechas", async () => {
    vi.mocked(evaluaciones.listarDeOrganizacion).mockResolvedValue([
      fila("e3", "29110-5-1-2", 8, false),
      fila("e2", "29110-1-1", 1, true),
      fila("e1", "29110-5-1-2", 8, true),
    ]);
    const historial = await historialDeOrganizacion(ORGANIZACION);

    expect(evaluaciones.listarDeOrganizacion).toHaveBeenCalledWith(ORGANIZACION);
    expect(historial.map((grupo) => grupo.norma.slug)).toEqual(["29110-1-1", "29110-5-1-2"]);
    expect(historial[1]).toEqual({
      norma: { slug: "29110-5-1-2", codigo: "ISO/IEC 29110-5-1-2", titulo: "Norma 29110-5-1-2" },
      evaluaciones: [
        { id: "e3", fecha: "2026-12-06", porcentaje: 50, estado: "En progreso", cerrada: false, evaluador: "Eva" },
        { id: "e1", fecha: "2026-12-06", porcentaje: 50, estado: "En progreso", cerrada: true, evaluador: "Eva" },
      ],
    });
  });

  it("el consultor también lo consulta", async () => {
    conRol("consultor");
    vi.mocked(evaluaciones.listarDeOrganizacion).mockResolvedValue([
      { ...fila("e1", "29110-1-1", 1, true), usuarios: null },
    ]);
    const [grupo] = await historialDeOrganizacion(ORGANIZACION);
    expect(grupo.evaluaciones[0].evaluador).toBeNull();
  });

  it("con un id que no es uuid devuelve vacío sin consultar", async () => {
    await expect(historialDeOrganizacion("../otra")).resolves.toEqual([]);
    expect(evaluaciones.listarDeOrganizacion).not.toHaveBeenCalled();
  });
});

describe("cerrarEvaluacion (RF-14)", () => {
  it("la cierra con el porcentaje y el estado calculados al cerrarla", async () => {
    vi.mocked(evaluaciones.cerrar).mockResolvedValue(null);
    await expect(cerrarEvaluacion(EVALUACION)).resolves.toBeNull();
    expect(evaluaciones.cerrar).toHaveBeenCalledWith(EVALUACION, RESULTADO);
  });

  it("si la evaluación no existe no intenta cerrarla", async () => {
    vi.mocked(evaluaciones.buscarParaCalcular).mockResolvedValue(null);
    await expect(cerrarEvaluacion(EVALUACION)).resolves.toContain("No se encontró");
    expect(evaluaciones.cerrar).not.toHaveBeenCalled();
  });

  it("el consultor no cierra", async () => {
    conRol("consultor");
    await expect(cerrarEvaluacion(EVALUACION)).rejects.toThrow("redirect:/sin-permiso");
    expect(evaluaciones.cerrar).not.toHaveBeenCalled();
  });

  it("un id manipulado no llega a la base", async () => {
    await expect(cerrarEvaluacion("1;drop")).resolves.toContain("No se encontró");
    expect(evaluaciones.buscarParaCalcular).not.toHaveBeenCalled();
    expect(evaluaciones.cerrar).not.toHaveBeenCalled();
  });

  it.each([
    ["no_encontrada", "ya estaba cerrada"],
    ["servicio", "No se pudo cerrar"],
  ] as const)("traduce el fallo %s", async (fallo, mensaje) => {
    vi.mocked(evaluaciones.cerrar).mockResolvedValue(fallo);
    await expect(cerrarEvaluacion(EVALUACION)).resolves.toContain(mensaje);
  });
});

describe("nuevaDesdeAnterior (RF-14)", () => {
  const anterior = {
    organizacion_id: "o1",
    norma_id: "n1",
    cerrada: true,
    respuestas: [
      { item_id: ITEM, valor: "P", observacion: "", responsable: "Ana", fecha: null, accion_mejora: "Completar" },
    ],
  };

  beforeEach(() => {
    vi.mocked(evaluaciones.buscarParaCopiar).mockResolvedValue(anterior);
    vi.mocked(evaluaciones.copiar).mockResolvedValue(NUEVA);
  });

  it("copia la evaluación cerrada, calcula su porcentaje con la lista vigente y devuelve la nueva", async () => {
    await expect(nuevaDesdeAnterior(EVALUACION)).resolves.toEqual({ evaluacionId: NUEVA });
    expect(evaluaciones.buscarAbierta).toHaveBeenCalledWith("o1", "n1");
    expect(evaluaciones.copiar).toHaveBeenCalledWith(anterior);
    expect(evaluaciones.buscarParaCalcular).toHaveBeenCalledWith(NUEVA);
    expect(evaluaciones.guardarResultado).toHaveBeenCalledWith(NUEVA, RESULTADO);
  });

  it("si ya hay una abierta de esa organización y norma, lleva a ella", async () => {
    vi.mocked(evaluaciones.buscarAbierta).mockResolvedValue(EVALUACION);
    await expect(nuevaDesdeAnterior(EVALUACION)).resolves.toEqual({ evaluacionId: EVALUACION });
    expect(evaluaciones.copiar).not.toHaveBeenCalled();
    expect(evaluaciones.guardarResultado).not.toHaveBeenCalled();
  });

  it("no parte de una evaluación abierta", async () => {
    vi.mocked(evaluaciones.buscarParaCopiar).mockResolvedValue({ ...anterior, cerrada: false });
    await expect(nuevaDesdeAnterior(EVALUACION)).resolves.toEqual({ error: expect.stringContaining("Cierra") });
    expect(evaluaciones.copiar).not.toHaveBeenCalled();
  });

  it("el consultor no la crea", async () => {
    conRol("consultor");
    await expect(nuevaDesdeAnterior(EVALUACION)).rejects.toThrow("redirect:/sin-permiso");
    expect(evaluaciones.copiar).not.toHaveBeenCalled();
  });

  it.each(["1;drop", undefined])("con un id inválido (%o) no consulta la base", async (id) => {
    await expect(nuevaDesdeAnterior(id)).resolves.toEqual({ error: expect.stringContaining("No se encontró") });
    expect(evaluaciones.buscarParaCopiar).not.toHaveBeenCalled();
  });

  it("si no existe no crea nada", async () => {
    vi.mocked(evaluaciones.buscarParaCopiar).mockResolvedValue(null);
    await expect(nuevaDesdeAnterior(EVALUACION)).resolves.toEqual({ error: expect.stringContaining("No se encontró") });
    expect(evaluaciones.copiar).not.toHaveBeenCalled();
  });
});
