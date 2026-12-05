import type { NormaContenido } from "@/domain/contenido";

/** Norma ficticia con el formato de CONTEXTO, sección 9. No es contenido real de ISO. */
export function normaDePrueba(cambios: Partial<NormaContenido> = {}): NormaContenido {
  return {
    codigo: "PRUEBA-1",
    slug: "prueba-1",
    titulo: "Norma de prueba",
    edicion: "2026",
    tipo: "Guías",
    proposito: "Propósito de prueba.",
    introduccion: "Introducción de prueba.",
    audiencia: "Equipos de prueba.",
    perfiles: ["Básico"],
    contenidoPrincipal: ["Elemento de prueba"],
    normasVinculadas: [],
    fuentes: [{ cita: "Fuente de prueba", url: "https://example.com" }],
    enlaceOficial: "https://example.com/norma",
    tipoAcceso: "gratuito",
    enlaceVerificadoEl: "2026-12-05",
    orden: 1,
    apartados: [
      {
        codigo: "A.1",
        nombre: "Apartado A",
        proceso: "Proceso A",
        actividad: "A.1",
        orden: 1,
        items: [1, 2, 3].map((n) => ({
          codigo: `A.1.${n}`,
          enunciado: `Ítem A.1.${n}`,
          productoEsperado: "Producto",
          rolResponsable: "GP",
          orden: n,
        })),
      },
      {
        codigo: "B.1",
        nombre: "Apartado B",
        proceso: "Proceso B",
        actividad: "B.1",
        orden: 2,
        items: [1, 2].map((n) => ({
          codigo: `B.1.${n}`,
          enunciado: `Ítem B.1.${n}`,
          productoEsperado: "Producto",
          rolResponsable: "PR",
          orden: n,
        })),
      },
    ],
    ...cambios,
  };
}
