// Datos conocidos para las pruebas del tablero y los reportes (DAN-07). Cada archivo de
// pruebas crea su propia organización con dos evaluaciones de la norma DEMO-1 del seed,
// así no depende de lo que cambien otras pruebas en paralelo. Resultados a mano:
//
//   Anterior (cerrada): C, C, P, NC, NA, sin responder → (2 + 0,5) / 5 = 50 %  En progreso
//   Actual (abierta):   C, C, C, P, NA, NC             → (3 + 0,5) / 5 = 70 %  En progreso (+20 pp)
//     Gestión de ejemplo (A.1.1 a A.1.3):        C, C, C   → 100 % Conforme
//     Implementación de ejemplo (A.2.1 a A.2.3): P, NA, NC → 0,5 / 2 = 25 % En inicio
//   Brechas de la actual: A.2.1 (P, con acción) y A.2.3 (NC, sin acción).
import { clienteServicio } from "../integration/apoyo";

const NORMA_DEMO = "20000000-0000-4000-a000-000000000001";
const item = (n: number) => `40000000-0000-4000-a000-00000000000${n}`;

type Valor = "C" | "P" | "NC" | "NA";

async function evaluar(organizacionId: string, respuestas: [number, Valor, string?][]) {
  const servicio = clienteServicio();
  const { data, error } = await servicio
    .from("evaluaciones")
    .insert({ organizacion_id: organizacionId, norma_id: NORMA_DEMO })
    .select("id")
    .single();
  if (error) throw error;
  const filas = respuestas.map(([n, valor, accion = ""]) => ({
    evaluacion_id: data.id,
    item_id: item(n),
    valor,
    responsable: "Responsable E2E",
    accion_mejora: accion,
  }));
  const insertadas = await servicio.from("respuestas").insert(filas);
  if (insertadas.error) throw insertadas.error;
  return data.id;
}

export interface DatosTablero {
  organizacionId: string;
  anteriorId: string;
  actualId: string;
}

export async function crearDatosTablero(nombre: string): Promise<DatosTablero> {
  const servicio = clienteServicio();
  const { data, error } = await servicio
    .from("organizaciones")
    .insert({ nombre, num_personas: 5, perfil_objetivo: "Básico" })
    .select("id")
    .single();
  if (error) throw error;

  const anteriorId = await evaluar(data.id, [
    [1, "C"],
    [2, "C"],
    [3, "P", "Completar el producto"],
    [4, "NC", "Definir la tarea"],
    [5, "NA"],
  ]);
  const cerrada = await servicio.from("evaluaciones").update({ cerrada: true }).eq("id", anteriorId);
  if (cerrada.error) throw cerrada.error;

  const actualId = await evaluar(data.id, [
    [1, "C"],
    [2, "C"],
    [3, "C"],
    [4, "P", "Revisar la construcción"],
    [5, "NA"],
    [6, "NC"],
  ]);
  return { organizacionId: data.id, anteriorId, actualId };
}

/** Borra la organización y sus evaluaciones (las respuestas se borran en cascada). */
export async function borrarDatosTablero(nombre: string) {
  const servicio = clienteServicio();
  const { data } = await servicio.from("organizaciones").select("id").eq("nombre", nombre);
  for (const { id } of data ?? []) {
    await servicio.from("evaluaciones").delete().eq("organizacion_id", id);
    await servicio.from("organizaciones").delete().eq("id", id);
  }
}
