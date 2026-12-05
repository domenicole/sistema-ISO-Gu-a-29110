// npm run content:import → valida content/ y lo carga en la base de .env.local.
// Si algún JSON es inválido no toca la base y muestra archivo y campo de cada error.
import { crearClienteAdmin } from "../src/lib/supabase/admin";
import { leerContenido } from "./contenido";
import { importarContenido } from "./importador";

async function main() {
  const { familias, errores, avisos } = await leerContenido();
  for (const aviso of avisos) console.warn(`Aviso: ${aviso}`);
  if (errores.length > 0) {
    console.error(`Contenido inválido (${errores.length} errores); no se importó nada:`);
    for (const error of errores) console.error(`  ${error}`);
    process.exit(1);
  }

  const registro = await importarContenido(crearClienteAdmin(), familias);
  console.log(registro.join("\n"));
  console.log("Importación terminada.");
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
