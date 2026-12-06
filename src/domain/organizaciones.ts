// Reglas de las organizaciones evaluadas (RF-05). Lógica pura: la usan el servicio
// y los formularios del navegador.

/** Por encima de este número de personas ya no se considera una entidad muy pequeña (VSE). */
export const LIMITE_VSE = 25;

export const excedeVSE = (numPersonas: number) => numPersonas > LIMITE_VSE;
