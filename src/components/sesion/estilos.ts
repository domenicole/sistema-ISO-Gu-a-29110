// Estilos de las pantallas de acceso, según la guía de diseño del equipo.
// Cuando JEA-01 defina los colores globales, estos valores se cambian por sus tokens.
export const foco =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#245B9E]";

const boton = `inline-flex h-10 items-center justify-center rounded-lg px-4 text-sm font-medium transition-colors duration-120 ease-out motion-reduce:transition-none ${foco}`;

export const botonPrimario = `${boton} bg-[#245B9E] text-white hover:bg-[#142D4E] disabled:opacity-70`;

export const botonSecundario = `${boton} border border-[#CBD5E1] bg-white text-[#263445] hover:bg-[#F8FAFC]`;
