import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  formularioApartado,
  formularioFamilia,
  formularioItem,
  formularioNorma,
  fuentesATexto,
  fuentesDesdeTexto,
  porComas,
  porLineas,
  validarFormulario,
} from "@/domain/formularios-contenido";
import * as repositorio from "@/repositories/contenido";
import { requireRol } from "@/services/auth";
import {
  crearApartado,
  crearFamilia,
  crearNorma,
  editarItem,
  eliminarFamilia,
  eliminarItem,
  eliminarNorma,
} from "@/services/contenido";

vi.mock("@/repositories/contenido", () => ({
  insertar: vi.fn(),
  actualizar: vi.fn(),
  eliminar: vi.fn(),
  crearNorma: vi.fn(),
  cambiarNorma: vi.fn(),
  crearItem: vi.fn(),
  cambiarItem: vi.fn(),
}));
vi.mock("@/services/auth", () => ({ requireRol: vi.fn() }));

const ID = "00000000-0000-4000-a000-00000000000a";

/** Lo que envía el formulario de norma: todo texto, como FormData. */
const normaEnviada = {
  codigo: "ISO/IEC 25010:2023",
  slug: "",
  titulo: "Modelo de calidad",
  edicion: "2023",
  tipo: "Modelo",
  proposito: "Propósito.",
  introduccion: "Introducción.",
  audiencia: "Equipos.",
  perfiles: " Básico ,, Intermedio ",
  contenidoPrincipal: "Uno\n\n  Dos  \n",
  normasVinculadas: ["29110-1"],
  fuentes: "Autor (2023). Libro.\nNorma | https://example.com/25010",
  enlaceOficial: "",
  tipoAcceso: "",
  enlaceVerificadoEl: "",
  orden: "3",
  id: ID, // campos ajenos al formulario se descartan
};

describe("conversión de los textos del formulario", () => {
  it("separa por líneas y por comas sin dejar vacíos", () => {
    expect(porLineas("a\n\n  b \n")).toEqual(["a", "b"]);
    expect(porComas(" a ,, b ")).toEqual(["a", "b"]);
  });

  it("lee una fuente por línea, con enlace opcional tras «|», y vuelve a escribirla igual", () => {
    const texto = "Autor (2023). Libro.\nNorma | https://example.com/25010";
    const fuentes = fuentesDesdeTexto(texto);
    expect(fuentes).toEqual([{ cita: "Autor (2023). Libro." }, { cita: "Norma", url: "https://example.com/25010" }]);
    expect(fuentesATexto(fuentes)).toBe(texto);
  });
});

describe("formularioNorma", () => {
  it("convierte el formulario a los campos del importador y genera el slug del código", () => {
    const resultado = validarFormulario(formularioNorma, normaEnviada);
    expect(resultado).toEqual({
      ok: true,
      datos: {
        codigo: "ISO/IEC 25010:2023",
        slug: "iso-iec-25010-2023",
        titulo: "Modelo de calidad",
        edicion: "2023",
        tipo: "Modelo",
        proposito: "Propósito.",
        introduccion: "Introducción.",
        audiencia: "Equipos.",
        perfiles: ["Básico", "Intermedio"],
        contenidoPrincipal: ["Uno", "Dos"],
        normasVinculadas: ["29110-1"],
        fuentes: [{ cita: "Autor (2023). Libro." }, { cita: "Norma", url: "https://example.com/25010" }],
        enlaceOficial: null,
        tipoAcceso: null,
        enlaceVerificadoEl: null,
        orden: 3,
      },
    });
  });

  it("aplica las mismas reglas que el importador y nombra el campo de cada problema", () => {
    const resultado = validarFormulario(formularioNorma, {
      ...normaEnviada,
      titulo: "  ",
      slug: "Con Espacios",
      fuentes: "Cita | ftp://no-vale",
      tipoAcceso: "regalado",
      orden: "dos",
    });
    expect(resultado.ok).toBe(false);
    expect(!resultado.ok && resultado.errores).toEqual([
      "Slug: Solo minúsculas, números y guiones, p. ej. 29110-5-1-2",
      "Título: No puede estar vacío",
      "Fuentes, línea 1: Debe ser un enlace http(s)",
      expect.stringMatching(/^Tipo de acceso: /),
      "Orden: Debe ser un número entero",
    ]);
  });

  it("exige contenido principal y al menos una fuente", () => {
    const resultado = validarFormulario(formularioNorma, { ...normaEnviada, contenidoPrincipal: "\n", fuentes: "" });
    expect(!resultado.ok && resultado.errores).toEqual([
      "Contenido principal: Indica al menos un elemento",
      "Fuentes: Cita al menos una fuente",
    ]);
  });
});

describe("formularios de familia, apartado e ítem", () => {
  it("toma vacío lo que no llega y convierte el orden a número", () => {
    expect(validarFormulario(formularioApartado, { codigo: "PC.1", nombre: "Adecuación", orden: "" })).toEqual({
      ok: true,
      datos: { codigo: "PC.1", nombre: "Adecuación", proceso: "", actividad: "", orden: 0 },
    });
    expect(validarFormulario(formularioItem, { codigo: "PC.1.1", enunciado: "Tarea", orden: "2" })).toMatchObject({
      ok: true,
      datos: { productoEsperado: "", rolResponsable: "", orden: 2 },
    });
  });

  it("rechaza códigos vacíos y órdenes negativos o con decimales", () => {
    const familia = validarFormulario(formularioFamilia, { codigo: "", nombre: "X", descripcion: "Y" });
    expect(!familia.ok && familia.errores).toEqual(["Código: No puede estar vacío"]);
    const item = validarFormulario(formularioItem, { codigo: "A", enunciado: "B", orden: "1.5" });
    expect(!item.ok && item.errores).toEqual(["Orden: Debe ser un número entero"]);
    const apartado = validarFormulario(formularioApartado, { codigo: "A", nombre: "B", orden: "-1" });
    expect(apartado.ok).toBe(false);
  });
});

describe("servicio de administración de contenido", () => {
  beforeEach(() => vi.resetAllMocks());

  it("exige el rol administrador antes de escribir", async () => {
    vi.mocked(requireRol).mockRejectedValue(new Error("redirect:/sin-permiso"));
    await expect(crearFamilia({ codigo: "X", nombre: "Y", descripcion: "Z" })).rejects.toThrow("sin-permiso");
    await expect(eliminarItem(ID)).rejects.toThrow("sin-permiso");
    expect(requireRol).toHaveBeenCalledWith("administrador");
    expect(repositorio.insertar).not.toHaveBeenCalled();
    expect(repositorio.eliminar).not.toHaveBeenCalled();
  });

  it("no escribe si el formulario no es válido", async () => {
    const resultado = await crearFamilia({ codigo: "", nombre: "", descripcion: "" });
    expect(resultado.ok).toBe(false);
    expect(repositorio.insertar).not.toHaveBeenCalled();
  });

  it("rechaza ids que no son uuid sin consultar la base", async () => {
    expect(await eliminarNorma("1; drop table normas")).toEqual({
      ok: false,
      errores: ["Los datos enviados no son válidos. Actualiza la página."],
    });
    expect(repositorio.eliminar).not.toHaveBeenCalled();
  });

  it("crea con el padre indicado y devuelve el id nuevo", async () => {
    vi.mocked(repositorio.crearNorma).mockResolvedValue({ id: "nueva" });
    expect(await crearNorma(ID, normaEnviada)).toEqual({ ok: true, id: "nueva" });
    expect(repositorio.crearNorma).toHaveBeenCalledWith(ID, expect.objectContaining({ slug: "iso-iec-25010-2023" }));

    vi.mocked(repositorio.insertar).mockResolvedValue({ id: "ap" });
    await crearApartado(ID, { codigo: "PC.1", nombre: "Adecuación", orden: "1" });
    expect(repositorio.insertar).toHaveBeenCalledWith("apartados", expect.objectContaining({ norma_id: ID, codigo: "PC.1" }));
  });

  it("explica por qué la base no deja eliminar o guardar", async () => {
    vi.mocked(repositorio.eliminar).mockResolvedValue("en_uso");
    expect(await eliminarFamilia(ID)).toEqual({
      ok: false,
      errores: ["No se puede eliminar: la familia todavía tiene normas. Elimínalas primero."],
    });
    expect(await eliminarNorma(ID)).toEqual({ ok: false, errores: ["No se puede eliminar: la norma ya tiene evaluaciones."] });
    expect(await eliminarItem(ID)).toEqual({
      ok: false,
      errores: ["No se puede eliminar: el ítem ya fue respondido en una evaluación."],
    });

    vi.mocked(repositorio.cambiarItem).mockResolvedValue("repetido");
    expect(await editarItem(ID, { codigo: "PC.1.2", enunciado: "Tarea", orden: "1" })).toEqual({
      ok: false,
      errores: ["Este apartado ya tiene un ítem con ese código."],
    });
  });

  it("un cambio que no afecta filas (sin permiso o ya borrado) no se da por guardado", async () => {
    vi.mocked(repositorio.cambiarItem).mockResolvedValue("sin_efecto");
    const resultado = await editarItem(ID, { codigo: "PC.1.1", enunciado: "Tarea", orden: "1" });
    expect(resultado).toEqual({
      ok: false,
      errores: ["No se encontró el ítem o no tienes permiso. Actualiza la página."],
    });
  });
});
