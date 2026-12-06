// Campos de los formularios simples de contenido. Los nombres coinciden con los de
// src/domain/formularios-contenido.ts, que es quien valida.

export interface CampoFormulario {
  nombre: string;
  etiqueta: string;
  ayuda?: string;
  /** «area» ocupa todo el ancho y admite varias líneas. */
  tipo?: "texto" | "numero" | "area";
  requerido?: boolean;
}

/** Solo los valores que muestra el formulario (lo demás no viaja al navegador). */
export function valoresDe(campos: CampoFormulario[], fuente: object): Record<string, string | number> {
  const datos = fuente as Record<string, unknown>;
  return Object.fromEntries(campos.map(({ nombre }) => [nombre, String(datos[nombre] ?? "")]));
}

const ORDEN: CampoFormulario = {
  nombre: "orden",
  etiqueta: "Orden",
  ayuda: "Posición; menor va antes.",
  tipo: "numero",
  requerido: true,
};

export const CAMPOS_FAMILIA: CampoFormulario[] = [
  { nombre: "codigo", etiqueta: "Código", ayuda: "Único, p. ej. ISO/IEC 29110.", requerido: true },
  { nombre: "nombre", etiqueta: "Nombre", requerido: true },
  { nombre: "descripcion", etiqueta: "Descripción", tipo: "area", requerido: true },
];

export const CAMPOS_APARTADO: CampoFormulario[] = [
  { nombre: "codigo", etiqueta: "Código", ayuda: "Único en la norma, p. ej. PM.1.", requerido: true },
  { nombre: "nombre", etiqueta: "Nombre", requerido: true },
  { nombre: "proceso", etiqueta: "Proceso", ayuda: "Opcional." },
  { nombre: "actividad", etiqueta: "Actividad", ayuda: "Opcional." },
  ORDEN,
];

export const CAMPOS_ITEM: CampoFormulario[] = [
  { nombre: "codigo", etiqueta: "Código", ayuda: "Único en el apartado, p. ej. PM.1.1.", requerido: true },
  ORDEN,
  { nombre: "enunciado", etiqueta: "Enunciado", ayuda: "La tarea o requisito que se verifica.", tipo: "area", requerido: true },
  { nombre: "productoEsperado", etiqueta: "Producto esperado", ayuda: "Opcional." },
  { nombre: "rolResponsable", etiqueta: "Rol responsable", ayuda: "Opcional." },
];
