import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Database } from "@/lib/supabase/database.types";
import { importarContenido } from "../../scripts/importador";
import { normaDePrueba } from "../fixtures/norma-valida";

// El repositorio importa el cliente con cookies de Next; el importador no lo usa.
vi.mock("@/lib/supabase/server", () => ({ crearClienteServidor: vi.fn() }));

// Necesita Supabase LOCAL con los datos de desarrollo: nunca se ejecuta contra la nube.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const secreta = process.env.SUPABASE_SECRET_KEY ?? "";
const hayLocal = url.startsWith("http://127.0.0.1") && secreta !== "";

const familia = { codigo: "PRUEBA-IMPORTADOR", nombre: "Familia de prueba", descripcion: "Se borra al terminar." };
const ORGANIZACION_SEED = "50000000-0000-4000-a000-000000000001";

describe.skipIf(!hayLocal)("importador de contenido (Supabase local)", () => {
  // Se crea en beforeAll: el cuerpo del describe corre aunque se omita, y en el CI no hay clave.
  let cliente: SupabaseClient<Database>;

  async function contar() {
    const { data: norma } = await cliente
      .from("normas")
      .select("id, titulo, apartados(codigo, items(codigo))")
      .eq("codigo", "PRUEBA-1")
      .single();
    const { count: familias } = await cliente
      .from("familias")
      .select("*", { count: "exact", head: true })
      .eq("codigo", familia.codigo);
    const items = norma!.apartados.flatMap((a) => a.items.map((i) => i.codigo)).sort();
    return { familias, titulo: norma!.titulo, apartados: norma!.apartados.length, items, normaId: norma!.id };
  }

  async function limpiar() {
    const { data } = await cliente.from("normas").select("id").eq("codigo", "PRUEBA-1");
    const ids = (data ?? []).map((n) => n.id);
    await cliente.from("evaluaciones").delete().in("norma_id", ids);
    await cliente.from("normas").delete().in("id", ids);
    await cliente.from("familias").delete().eq("codigo", familia.codigo);
  }

  beforeAll(async () => {
    cliente = createClient<Database>(url, secreta, { auth: { persistSession: false } });
    await limpiar();
  });
  afterAll(limpiar);

  it("importar dos veces no duplica y actualiza los textos", async () => {
    await importarContenido(cliente, [{ carpeta: "prueba", familia, normas: [normaDePrueba()] }]);
    const primera = await contar();
    await importarContenido(cliente, [
      { carpeta: "prueba", familia, normas: [normaDePrueba({ titulo: "Título nuevo" })] },
    ]);
    const segunda = await contar();

    expect(primera).toMatchObject({ familias: 1, apartados: 2 });
    expect(primera.items).toHaveLength(5);
    expect(segunda).toEqual({ ...primera, titulo: "Título nuevo" });
  });

  it("borra lo que salió del JSON, pero conserva ítems con respuestas", async () => {
    const { normaId } = await contar();
    const { data: items } = await cliente.from("items").select("id, codigo").in("codigo", ["B.1.1", "B.1.2"]);
    const evaluado = items!.find((i) => i.codigo === "B.1.1")!;
    const { data: evaluacion } = await cliente
      .from("evaluaciones")
      .insert({ organizacion_id: ORGANIZACION_SEED, norma_id: normaId })
      .select("id")
      .single();
    await cliente.from("respuestas").insert({ evaluacion_id: evaluacion!.id, item_id: evaluado.id, valor: "C" });

    // Nueva versión del JSON sin el apartado B.1 (y con más ítems en A.1 para seguir en el mínimo).
    const norma = normaDePrueba();
    const a = norma.apartados[0];
    const extra = [4, 5].map((n) => ({ ...a.items[0], codigo: `A.1.${n}`, orden: n }));
    const registro = await importarContenido(cliente, [
      { carpeta: "prueba", familia, normas: [{ ...norma, apartados: [{ ...a, items: [...a.items, ...extra] }] }] },
    ]);

    const despues = await contar();
    expect(despues.items).toEqual(["A.1.1", "A.1.2", "A.1.3", "A.1.4", "A.1.5", "B.1.1"]);
    expect(despues.apartados).toBe(2); // B.1 se conserva porque B.1.1 tiene respuestas
    expect(registro.join("\n")).toContain("se conservan B.1.1");
  });
});
