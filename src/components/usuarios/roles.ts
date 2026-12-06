// Nombres visibles de los roles. Sirve en el navegador: de services/auth solo toma el tipo.
import type { Rol } from "@/services/auth";

const ETIQUETAS: Record<Rol, string> = {
  administrador: "Administrador",
  evaluador: "Evaluador",
  consultor: "Consultor",
};

export const OPCIONES_ROL = Object.entries(ETIQUETAS).map(([valor, etiqueta]) => ({
  valor,
  etiqueta,
}));
