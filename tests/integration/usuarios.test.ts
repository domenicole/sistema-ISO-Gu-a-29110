// La base impide quedarse sin administradores (DOM-05), se pida como se pida.
// Cuenta con que la única administradora activa es la cuenta de desarrollo.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  ADMIN_SEED,
  administradoresActivos,
  borrarCuentas,
  CLAVE,
  clienteDe,
  clienteServicio,
  hayLocal,
  restaurarAdmin,
} from "./apoyo";

type Cliente = ReturnType<typeof clienteServicio>;

const SEGUNDA = "segunda-admin@ejemplo.test";
const RESTRICCION = "23514";

describe.skipIf(!hayLocal)("último administrador (Supabase local)", () => {
  let servicio: Cliente;
  let admin: Cliente;

  async function limpiar() {
    await restaurarAdmin();
    await borrarCuentas(SEGUNDA);
  }

  beforeAll(async () => {
    servicio = clienteServicio();
    await limpiar();
    // Si hubiera otros administradores, las pruebas cambiarían la cuenta equivocada.
    expect(await administradoresActivos(), "ejecuta npm run db:reset").toEqual([ADMIN_SEED]);
    admin = await clienteDe("admin@ejemplo.test");
  });

  afterAll(limpiar);

  it("el único administrador no puede perder el rol ni quedar desactivado", async () => {
    for (const cliente of [admin, servicio]) {
      for (const cambios of [{ rol: "consultor" }, { activo: false }]) {
        const { error } = await cliente.from("usuarios").update(cambios).eq("id", ADMIN_SEED);
        expect(error?.code, JSON.stringify(cambios)).toBe(RESTRICCION);
        expect(error?.message).toContain("al menos un administrador");
      }
    }
  });

  it("sí puede cambiar su nombre", async () => {
    const { data } = await admin
      .from("usuarios")
      .update({ nombre: "Administrador de prueba", rol: "administrador" })
      .eq("id", ADMIN_SEED)
      .select("id");
    expect(data).toHaveLength(1);
  });

  it("con dos administradores, no se les puede quitar el rol a ambos a la vez", async () => {
    const { data: cuenta, error } = await servicio.auth.admin.createUser({
      email: SEGUNDA,
      password: CLAVE,
      email_confirm: true,
    });
    expect(error).toBeNull();
    const id = cuenta.user!.id;
    await servicio.from("usuarios").update({ rol: "administrador" }).eq("id", id);

    const todos = await servicio.from("usuarios").update({ rol: "consultor" }).eq("rol", "administrador");
    expect(todos.error?.code).toBe(RESTRICCION);

    // De a uno sí: la segunda puede dejar el cargo porque queda otra.
    const segunda = await clienteDe(SEGUNDA);
    const propio = await segunda.from("usuarios").update({ rol: "consultor" }).eq("id", id).select("rol");
    expect(propio.data).toEqual([{ rol: "consultor" }]);
  });
});
