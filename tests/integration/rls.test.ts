// Permisos por rol aplicados por la base (RNF-03): se llama a la API directamente,
// sin pasar por la aplicación.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { borrarCuentas, clienteAnonimo, clienteDe, clienteServicio, CLAVE, hayLocal } from "./apoyo";

type Cliente = ReturnType<typeof clienteAnonimo>;

const TABLAS = [
  "familias",
  "normas",
  "apartados",
  "items",
  "usuarios",
  "organizaciones",
  "evaluaciones",
  "respuestas",
  "evidencias",
] as const;

const NORMA_DEMO = "20000000-0000-4000-a000-000000000001";
const APARTADO_DEMO = "30000000-0000-4000-a000-000000000001";
const ITEM_DEMO = "40000000-0000-4000-a000-000000000001";
const FAMILIA = "PRUEBA-RLS";
const ORGANIZACION = "Organización de prueba RLS";
const INACTIVA = "inactiva-rls@ejemplo.test";
// Códigos de error de PostgreSQL.
const SIN_PERMISO = "42501";
const RESTRICCION = "23514";

describe.skipIf(!hayLocal)("políticas RLS (Supabase local)", () => {
  let servicio: Cliente;
  let admin: Cliente;
  let evaluador: Cliente;
  let consultor: Cliente;
  let inactiva: Cliente;
  let idInactiva: string;
  let organizacion: string;
  let evaluacion: string;
  let normaAjena: string;
  let apartadoAjeno: string;
  let itemAjeno: string;

  async function limpiar() {
    const { data: organizaciones } = await servicio.from("organizaciones").select("id").eq("nombre", ORGANIZACION);
    const ids = (organizaciones ?? []).map((o) => o.id);
    await servicio.from("evaluaciones").delete().in("organizacion_id", ids);
    await servicio.from("organizaciones").delete().in("id", ids);
    await servicio.from("normas").delete().eq("codigo", FAMILIA);
    await servicio.from("familias").delete().eq("codigo", FAMILIA);
    await borrarCuentas(INACTIVA);
  }

  beforeAll(async () => {
    servicio = clienteServicio();
    await limpiar();

    // Cuenta propia para desactivar, sin tocar las de desarrollo que usan otras pruebas.
    const { data: cuenta, error } = await servicio.auth.admin.createUser({
      email: INACTIVA,
      password: CLAVE,
      email_confirm: true,
    });
    if (error) throw error;
    idInactiva = cuenta.user.id;
    await servicio.from("usuarios").update({ rol: "administrador", activo: false }).eq("id", idInactiva);

    const familia = await servicio
      .from("familias")
      .insert({ codigo: FAMILIA, nombre: "Familia de prueba" })
      .select("id")
      .single();
    const norma = await servicio
      .from("normas")
      .insert({ familia_id: familia.data!.id, codigo: FAMILIA, slug: "prueba-rls", titulo: "Otra", tipo: "Guías" })
      .select("id")
      .single();
    normaAjena = norma.data!.id;
    const apartado = await servicio
      .from("apartados")
      .insert({ norma_id: normaAjena, codigo: "X.1", nombre: "Apartado" })
      .select("id")
      .single();
    apartadoAjeno = apartado.data!.id;
    const item = await servicio
      .from("items")
      .insert({ apartado_id: apartadoAjeno, codigo: "X.1.1", enunciado: "Ítem de otra norma" })
      .select("id")
      .single();
    itemAjeno = item.data!.id;

    [admin, evaluador, consultor, inactiva] = await Promise.all(
      ["admin@ejemplo.test", "evaluador@ejemplo.test", "consultor@ejemplo.test", INACTIVA].map(clienteDe),
    );
  });

  afterAll(limpiar);

  it("quien no tiene sesión no lee ninguna tabla", async () => {
    const anonimo = clienteAnonimo();
    for (const tabla of TABLAS) {
      const { data, error } = await anonimo.from(tabla).select("id").limit(1);
      expect(error?.code, tabla).toBe(SIN_PERMISO);
      expect(data, tabla).toBeNull();
    }
  });

  it("sin sesión solo responde la consulta de actividad (keep-alive)", async () => {
    const { data, error } = await clienteAnonimo().rpc("latido");
    expect(error).toBeNull();
    expect(data).toBe(true);
  });

  it("una cuenta desactivada solo ve su propio perfil, aunque fuera administrador", async () => {
    for (const tabla of TABLAS.filter((t) => t !== "usuarios")) {
      const { data } = await inactiva.from(tabla).select("id");
      expect(data, tabla).toEqual([]);
    }
    const { data: perfiles } = await inactiva.from("usuarios").select("id");
    expect(perfiles).toEqual([{ id: idInactiva }]);

    const alta = await inactiva.from("familias").insert({ codigo: "NO", nombre: "No" });
    expect(alta.error?.code).toBe(SIN_PERMISO);
  });

  it("los tres roles leen el contenido y las evaluaciones", async () => {
    for (const cliente of [admin, evaluador, consultor]) {
      expect((await cliente.from("normas").select("id")).data?.length).toBeGreaterThan(0);
      expect((await cliente.from("evaluaciones").select("id")).data?.length).toBeGreaterThan(0);
    }
  });

  it("el consultor no puede escribir nada", async () => {
    const alta = await consultor.from("organizaciones").insert({ nombre: ORGANIZACION, num_personas: 3 });
    expect(alta.error?.code).toBe(SIN_PERMISO);
    const contenido = await consultor.from("familias").insert({ codigo: "NO", nombre: "No" });
    expect(contenido.error?.code).toBe(SIN_PERMISO);

    // Cambios y bajas sin permiso no fallan: simplemente no afectan ninguna fila.
    const cambios = await Promise.all([
      consultor.from("normas").update({ titulo: "Cambiado" }).eq("id", NORMA_DEMO).select("id"),
      consultor.from("respuestas").update({ valor: "C" }).eq("item_id", ITEM_DEMO).select("id"),
      consultor.from("usuarios").update({ rol: "administrador" }).eq("correo", "consultor@ejemplo.test").select("id"),
      consultor.from("evidencias").delete().eq("tipo", "enlace").select("id"),
      consultor.from("items").delete().eq("id", ITEM_DEMO).select("id"),
    ]);
    for (const { data } of cambios) expect(data).toEqual([]);

    const { data } = await servicio.from("usuarios").select("rol").eq("correo", "consultor@ejemplo.test").single();
    expect(data?.rol).toBe("consultor");
  });

  it("el evaluador registra organizaciones y evalúa", async () => {
    const alta = await evaluador
      .from("organizaciones")
      .insert({ nombre: ORGANIZACION, num_personas: 3 })
      .select("id")
      .single();
    expect(alta.error).toBeNull();
    organizacion = alta.data!.id;

    const nueva = await evaluador
      .from("evaluaciones")
      .insert({ organizacion_id: organizacion, norma_id: NORMA_DEMO })
      .select("id")
      .single();
    expect(nueva.error).toBeNull();
    evaluacion = nueva.data!.id;

    const respuesta = await evaluador
      .from("respuestas")
      .insert({ evaluacion_id: evaluacion, item_id: ITEM_DEMO, valor: "P" })
      .select("id")
      .single();
    expect(respuesta.error).toBeNull();

    const evidencia = await evaluador
      .from("evidencias")
      .insert({ respuesta_id: respuesta.data!.id, tipo: "enlace", ruta: "https://example.com/e" })
      .select("id");
    expect(evidencia.error).toBeNull();
    const baja = await evaluador.from("evidencias").delete().eq("id", evidencia.data![0].id).select("id");
    expect(baja.data).toHaveLength(1);
  });

  it("el evaluador no administra contenido ni usuarios", async () => {
    const alta = await evaluador.from("familias").insert({ codigo: "NO", nombre: "No" });
    expect(alta.error?.code).toBe(SIN_PERMISO);
    const norma = await evaluador.from("normas").update({ titulo: "Cambiado" }).eq("id", NORMA_DEMO).select("id");
    expect(norma.data).toEqual([]);
    const usuario = await evaluador.from("usuarios").update({ activo: true }).eq("id", idInactiva).select("id");
    expect(usuario.data).toEqual([]);
  });

  it("el administrador gestiona contenido y usuarios, sin cambiar correos ni crear perfiles", async () => {
    const apartado = await admin
      .from("apartados")
      .insert({ norma_id: normaAjena, codigo: "X.2", nombre: "Nuevo" })
      .select("id")
      .single();
    expect(apartado.error).toBeNull();
    const baja = await admin.from("apartados").delete().eq("id", apartado.data!.id).select("id");
    expect(baja.data).toHaveLength(1);

    const usuario = await admin.from("usuarios").update({ nombre: "Renombrada" }).eq("id", idInactiva).select("id");
    expect(usuario.data).toHaveLength(1);

    const correo = await admin.from("usuarios").update({ correo: "otro@ejemplo.test" }).eq("id", idInactiva);
    expect(correo.error?.code).toBe(SIN_PERMISO);
    const perfil = await admin.from("usuarios").delete().eq("id", idInactiva);
    expect(perfil.error?.code).toBe(SIN_PERMISO);
  });

  it("una respuesta no puede usar un ítem de otra norma, ni con la clave secreta", async () => {
    for (const cliente of [evaluador, servicio]) {
      const { error } = await cliente
        .from("respuestas")
        .insert({ evaluacion_id: evaluacion, item_id: itemAjeno, valor: "C" });
      expect(error?.code).toBe(RESTRICCION);
      expect(error?.message).toContain("no pertenece");
    }
  });

  it("evaluaciones, apartados e ítems no se mueven a otra norma o apartado", async () => {
    const cambios = await Promise.all([
      evaluador.from("evaluaciones").update({ norma_id: normaAjena }).eq("id", evaluacion),
      admin.from("apartados").update({ norma_id: NORMA_DEMO }).eq("id", apartadoAjeno),
      admin.from("items").update({ apartado_id: APARTADO_DEMO }).eq("id", itemAjeno),
    ]);
    for (const { error } of cambios) expect(error?.code).toBe(RESTRICCION);
  });
});
