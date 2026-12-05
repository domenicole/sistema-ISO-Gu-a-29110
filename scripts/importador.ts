// Carga idempotente del contenido en la base (JEA-02). Lo ejecuta scripts/importar-contenido.ts
// y lo prueba tests/integration/importador.test.ts.
import { guardarFamilia, guardarNorma, type ClienteSupabase } from "../src/repositories/contenido";
import type { FamiliaLeida } from "./contenido";

/**
 * Guarda familias y normas por su código: repetir la importación actualiza en lugar
 * de duplicar, y nunca borra ítems que ya tienen respuestas. Devuelve el registro de lo hecho.
 */
export async function importarContenido(cliente: ClienteSupabase, familias: FamiliaLeida[]): Promise<string[]> {
  const registro: string[] = [];
  for (const { familia, normas } of familias) {
    const familiaId = await guardarFamilia(cliente, familia);
    registro.push(`Familia ${familia.codigo}: ${normas.length} normas`);
    for (const norma of normas) {
      const resumen = await guardarNorma(cliente, familiaId, norma);
      let linea = `  ${norma.codigo}: ${resumen.apartados} apartados, ${resumen.items} ítems`;
      if (resumen.borrados > 0) linea += `, ${resumen.borrados} sobrantes borrados`;
      registro.push(linea);
      if (resumen.conservados.length > 0) {
        registro.push(
          `  ⚠ ${norma.codigo}: se conservan ${resumen.conservados.join(", ")} (ya no están en el JSON, pero tienen respuestas)`,
        );
      }
    }
  }
  return registro;
}
