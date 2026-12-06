import { beforeEach, describe, expect, it, vi } from "vitest";
import * as repositorio from "@/repositories/contenido";
import { listarNormas, obtenerNorma } from "@/services/contenido";

vi.mock("@/repositories/contenido", () => ({
  listarFamilias: vi.fn(),
  listarNormas: vi.fn(),
  buscarNormaPorSlug: vi.fn(),
}));
// La lectura no exige rol; la administración sí, y se prueba en admin-contenido.test.ts.
vi.mock("@/services/auth", () => ({ requireRol: vi.fn() }));

const fila = {
  id: "n1",
  familia_id: "f1",
  codigo: "PRUEBA-1",
  slug: "prueba-1",
  titulo: "Norma de prueba",
  edicion: "2026",
  tipo: "Guías",
  proposito: "",
  introduccion: "",
  audiencia: "",
  perfiles: ["Básico"],
  contenido_principal: ["Uno"],
  normas_vinculadas: [],
  fuentes: [{ cita: "Fuente", url: "https://example.com" }],
  enlace_oficial: null,
  tipo_acceso: "pago",
  enlace_verificado_el: null,
  orden: 1,
};
const item = (codigo: string, orden: number) => ({
  id: codigo,
  codigo,
  enunciado: `Ítem ${codigo}`,
  producto_esperado: "Producto",
  rol_responsable: "GP",
  orden,
});

beforeEach(() => vi.resetAllMocks());

describe("servicio de contenido", () => {
  it("listarNormas convierte las filas a camelCase", async () => {
    vi.mocked(repositorio.listarNormas).mockResolvedValue([fila]);
    const [norma] = await listarNormas("f1");
    expect(repositorio.listarNormas).toHaveBeenCalledWith("f1");
    expect(norma).toMatchObject({
      familiaId: "f1",
      contenidoPrincipal: ["Uno"],
      tipoAcceso: "pago",
      fuentes: [{ cita: "Fuente", url: "https://example.com" }],
    });
  });

  it("descarta fuentes con formato inválido", async () => {
    vi.mocked(repositorio.listarNormas).mockResolvedValue([{ ...fila, fuentes: [{ titulo: "x" }] }]);
    const [norma] = await listarNormas();
    expect(norma.fuentes).toEqual([]);
  });

  it("obtenerNorma ordena apartados e ítems", async () => {
    vi.mocked(repositorio.buscarNormaPorSlug).mockResolvedValue({
      ...fila,
      apartados: [
        { id: "b", codigo: "B", nombre: "B", proceso: "", actividad: "", orden: 2, items: [item("B.1", 1)] },
        {
          id: "a",
          codigo: "A",
          nombre: "A",
          proceso: "",
          actividad: "",
          orden: 1,
          items: [item("A.2", 2), item("A.1", 1)],
        },
      ],
    });
    const norma = await obtenerNorma("prueba-1");
    expect(norma?.apartados.map((a) => a.codigo)).toEqual(["A", "B"]);
    expect(norma?.apartados[0].items.map((i) => i.codigo)).toEqual(["A.1", "A.2"]);
    expect(norma?.apartados[0].items[0]).toMatchObject({ productoEsperado: "Producto", rolResponsable: "GP" });
  });

  it("obtenerNorma devuelve null si el slug no existe", async () => {
    vi.mocked(repositorio.buscarNormaPorSlug).mockResolvedValue(null);
    await expect(obtenerNorma("no-existe")).resolves.toBeNull();
  });
});
