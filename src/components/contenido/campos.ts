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

export const CAMPOS_FAMILIA: CampoFormulario[] = [
  { nombre: "codigo", etiqueta: "Código", ayuda: "Único, p. ej. ISO/IEC 29110.", requerido: true },
  { nombre: "nombre", etiqueta: "Nombre", requerido: true },
  { nombre: "descripcion", etiqueta: "Descripción", tipo: "area", requerido: true },
];
