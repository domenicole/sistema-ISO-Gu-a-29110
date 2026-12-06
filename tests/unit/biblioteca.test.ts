import { describe, expect, it } from "vitest";
import { agruparPorTipo, buscar, capitulosVecinos, normalizar, terminos } from "@/domain/biblioteca";
import type { NormaConApartados } from "@/domain/contenido";

// Normas ficticias: solo importan tipo, orden y textos.
function norma(slug: string, tipo: string, orden: number, extra: Partial<NormaConApartados> = {}): NormaConApartados {
  return {
    id: slug,
    familiaId: "f1",
    codigo: `COD ${slug}`,
    slug,
    titulo: `Título ${slug}`,
    edicion: "2026",
    tipo,
    proposito: "",
    introduccion: "",
    audiencia: "",
    perfiles: [],
    contenidoPrincipal: [],
    normasVinculadas: [],
    fuentes: [],
    enlaceOficial: null,
    tipoAcceso: null,
    enlaceVerificadoEl: null,
    orden,
    apartados: [],
    ...extra,
  };
}

const item = (codigo: string, enunciado: string) => ({
  id: codigo,
  codigo,
  enunciado,
  productoEsperado: "",
  rolResponsable: "",
  orden: 1,
});

const normas = [
  norma("g-2", "Guías", 9),
  norma("v-1", "Visión general", 1),
  norma("p-1", "Perfiles", 3),
  norma("g-1", "Guías", 7),
  norma("v-2", "Visión general", 2),
];

describe("normalizar", () => {
  it("quita tildes, mayúsculas y espacios de más", () => {
    expect(normalizar("  Gestión   del PROYECTO ")).toBe("gestion del proyecto");
    expect(normalizar("Ítem ÑANDÚ")).toBe("item nandu");
  });

  it("separa la consulta en términos sin repetir", () => {
    expect(terminos("Plan  plan Gestión")).toEqual(["plan", "gestion"]);
    expect(terminos("   ")).toEqual([]);
  });
});

describe("agruparPorTipo", () => {
  it("agrupa por tipo y ordena grupos y normas según los datos, sin nombres fijos", () => {
    const grupos = agruparPorTipo(normas);
    expect(grupos.map((g) => g.tipo)).toEqual(["Visión general", "Perfiles", "Guías"]);
    expect(grupos[2].normas.map((n) => n.slug)).toEqual(["g-1", "g-2"]);
  });

  it("acepta tipos nuevos de otras familias", () => {
    expect(agruparPorTipo([norma("x", "Modelo de calidad", 1)]).map((g) => g.tipo)).toEqual(["Modelo de calidad"]);
  });
});

describe("capitulosVecinos", () => {
  it("da el anterior y el siguiente en orden de lectura, cruzando grupos", () => {
    const { anterior, siguiente } = capitulosVecinos(normas, "p-1");
    expect(anterior?.slug).toBe("v-2");
    expect(siguiente?.slug).toBe("g-1");
  });

  it("no tiene anterior en el primero ni siguiente en el último", () => {
    expect(capitulosVecinos(normas, "v-1").anterior).toBeNull();
    expect(capitulosVecinos(normas, "g-2").siguiente).toBeNull();
  });

  it("no cruza a otra familia", () => {
    const otra = norma("otra", "Guías", 99, { familiaId: "f2" });
    expect(capitulosVecinos([...normas, otra], "g-2").siguiente).toBeNull();
    expect(capitulosVecinos([...normas, otra], "otra")).toEqual({ anterior: null, siguiente: null });
  });

  it("devuelve null en ambos si el slug no existe", () => {
    expect(capitulosVecinos(normas, "no-existe")).toEqual({ anterior: null, siguiente: null });
  });
});

describe("buscar", () => {
  const conTextos = [
    norma("a", "Guías", 1, {
      titulo: "Gestión del proyecto",
      proposito: "Planificar el trabajo",
      apartados: [
        {
          id: "ap",
          codigo: "GP.1",
          nombre: "Planificación",
          proceso: "",
          actividad: "",
          orden: 1,
          items: [item("GP.1.1", "Revisar el enunciado del trabajo"), item("GP.1.2", "Definir el calendario")],
        },
      ],
    }),
    norma("b", "Perfiles", 0, { titulo: "Perfil básico", introduccion: "Describe la gestión de riesgos" }),
  ];

  it("no distingue tildes ni mayúsculas y respeta el orden de lectura", () => {
    const resultados = buscar(conTextos, "GESTION");
    expect(resultados.map((r) => r.norma.slug)).toEqual(["b", "a"]);
    expect(resultados[0].campos).toEqual(["Introducción"]);
    expect(resultados[1].campos).toEqual(["Título"]);
  });

  it("encuentra en ítems y devuelve los ítems que contienen todos los términos", () => {
    const [resultado] = buscar(conTextos, "enunciado trabajo");
    expect(resultado.norma.slug).toBe("a");
    expect(resultado.campos).toEqual(["Propósito", "Ítems"]);
    expect(resultado.items.map((i) => i.codigo)).toEqual(["GP.1.1"]);
  });

  it("exige que aparezcan todos los términos", () => {
    expect(buscar(conTextos, "gestión calendario").map((r) => r.norma.slug)).toEqual(["a"]);
    expect(buscar(conTextos, "gestión inexistente")).toEqual([]);
  });

  it("busca por código de ítem", () => {
    expect(buscar(conTextos, "gp.1.2")[0].items.map((i) => i.codigo)).toEqual(["GP.1.2"]);
  });

  it("una consulta vacía no devuelve nada", () => {
    expect(buscar(conTextos, "   ")).toEqual([]);
  });
});
