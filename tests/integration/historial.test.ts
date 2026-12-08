// Evaluaciones cerradas: solo lectura en la base (SAR-05, RF-14).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { clienteAnonimo, clienteDe, clienteServicio, hayLocal } from "./apoyo";

type Cliente = ReturnType<typeof clienteAnonimo>;

// Norma DEMO-1 del seed y dos de sus ítems.
const NORMA_DEMO = "20000000-0000-4000-a000-000000000001";
const ITEM = "40000000-0000-4000-a000-000000000001";
const OTRO_ITEM = "40000000-0000-4000-a000-000000000002";
const CERRADA = "55000";

describe.skipIf(!hayLocal)("evaluación cerrada (Supabase local)", () => {
  let servicio: Cliente;
  let evaluador: Cliente;
  let organizacionId = "";
  let evaluacionId = "";
  let respuestaId = "";
  let evidenciaId = "";

  beforeAll(async () => {
    servicio = clienteServicio();
    evaluador = await clienteDe("evaluador@ejemplo.test");

    const organizacion = await servicio
      .from("organizaciones")
      .insert({ nombre: `Historial ${Date.now()}`, num_personas: 3 })
      .select("id")
      .single();
    if (organizacion.error) throw organizacion.error;
    organizacionId = organizacion.data.id;

    const evaluacion = await servicio
      .from("evaluaciones")
      .insert({ organizacion_id: organizacionId, norma_id: NORMA_DEMO })
      .select("id")
      .single();
    if (evaluacion.error) throw evaluacion.error;
    evaluacionId = evaluacion.data.id;

    const respuesta = await servicio
      .from("respuestas")
      .insert({ evaluacion_id: evaluacionId, item_id: ITEM, valor: "C" })
      .select("id")
      .single();
    if (respuesta.error) throw respuesta.error;
    respuestaId = respuesta.data.id;

    const evidencia = await servicio
      .from("evidencias")
      .insert({ respuesta_id: respuestaId, tipo: "enlace", ruta: "https://example.com/acta" })
      .select("id")
      .single();
    if (evidencia.error) throw evidencia.error;
    evidenciaId = evidencia.data.id;
  });

  afterAll(async () => {
    // Borrar la evaluación cerrada sigue permitido y arrastra respuestas y evidencias.
    const borrada = await servicio.from("evaluaciones").delete().eq("id", evaluacionId);
    await servicio.from("organizaciones").delete().eq("id", organizacionId);
    expect(borrada.error).toBeNull();
  });

  it("el evaluador la cierra y fija su resultado en la misma operación", async () => {
    // 1 C de 6 ítems: 16,67 %, «En inicio». La aplicación lo calcula al cerrar.
    const { data, error } = await evaluador
      .from("evaluaciones")
      .update({ porcentaje: 16.67, estado: "En inicio", cerrada: true })
      .eq("id", evaluacionId)
      .select("porcentaje, estado, cerrada");
    expect(error).toBeNull();
    expect(data).toEqual([{ porcentaje: 16.67, estado: "En inicio", cerrada: true }]);
  });

  it("no se reabre ni cambia su porcentaje, ni con la clave secreta", async () => {
    const reabrir = await evaluador.from("evaluaciones").update({ cerrada: false }).eq("id", evaluacionId);
    expect(reabrir.error?.code).toBe(CERRADA);
    const porcentaje = await servicio.from("evaluaciones").update({ porcentaje: 100 }).eq("id", evaluacionId);
    expect(porcentaje.error?.code).toBe(CERRADA);
  });

  it("sus respuestas no se agregan, cambian ni borran", async () => {
    const nueva = await evaluador
      .from("respuestas")
      .insert({ evaluacion_id: evaluacionId, item_id: OTRO_ITEM, valor: "NC" });
    expect(nueva.error?.code).toBe(CERRADA);

    const cambio = await evaluador.from("respuestas").update({ valor: "NC" }).eq("id", respuestaId);
    expect(cambio.error?.code).toBe(CERRADA);
    const detalle = await servicio.from("respuestas").update({ observacion: "Tarde" }).eq("id", respuestaId);
    expect(detalle.error?.code).toBe(CERRADA);

    const borrado = await evaluador.from("respuestas").delete().eq("id", respuestaId);
    expect(borrado.error?.code).toBe(CERRADA);
  });

  it("sus evidencias no se agregan ni se quitan", async () => {
    const nueva = await evaluador
      .from("evidencias")
      .insert({ respuesta_id: respuestaId, tipo: "enlace", ruta: "https://example.com/otra" });
    expect(nueva.error?.code).toBe(CERRADA);

    const borrado = await evaluador.from("evidencias").delete().eq("id", evidenciaId);
    expect(borrado.error?.code).toBe(CERRADA);

    const { data } = await servicio.from("respuestas").select("valor, evidencias(id)").eq("id", respuestaId).single();
    expect(data).toEqual({ valor: "C", evidencias: [{ id: evidenciaId }] });
  });
});
