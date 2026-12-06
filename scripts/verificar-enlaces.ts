// npm run content:links [-- > informe.md] (o npx tsx scripts/verificar-enlaces.ts > informe.md)
// Revisa el enlace oficial y las fuentes de todas las normas de content/ e imprime un
// informe en Markdown. Termina con código 1 si hay enlaces rotos, enlaces oficiales que
// rechazan a los robots sin verificación a mano, o normas sin enlace oficial.
import { leerContenido } from "./contenido";
import { dictaminar, esPendiente, informeMarkdown, recolectarEnlaces, revisarEnlace, type FilaInforme } from "./enlaces";

/** Pocas peticiones a la vez para no parecer un ataque a los sitios de normas. */
const SIMULTANEAS = 4;

async function main() {
  const { familias, errores } = await leerContenido();
  if (errores.length > 0) {
    console.error(`Contenido inválido (${errores.length} errores); revisa con npm run test.`);
    process.exit(1);
  }

  const { enlaces, sinEnlaceOficial } = recolectarEnlaces(familias);
  const filas: FilaInforme[] = new Array(enlaces.length);
  let siguiente = 0;
  const trabajador = async () => {
    while (siguiente < enlaces.length) {
      const i = siguiente++;
      filas[i] = { enlace: enlaces[i], ...dictaminar(enlaces[i], await revisarEnlace(enlaces[i].url)) };
    }
  };
  await Promise.all(Array.from({ length: SIMULTANEAS }, trabajador));

  console.log(informeMarkdown(filas, sinEnlaceOficial, new Date().toISOString().slice(0, 10)));
  if (filas.some(esPendiente) || sinEnlaceOficial.length > 0) process.exit(1);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
