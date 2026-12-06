import { expect, test, type APIRequestContext, type APIResponse, type Page } from "@playwright/test";
import { borrarCuentas, clienteServicio, CLAVE, hayLocal } from "../integration/apoyo";
import { entrar, violaciones } from "./apoyo";

// Acceso y permisos por rol (DOM-08, RF-14, RNF-03). Las pruebas del primer bloque no usan
// la base y también corren contra un despliegue (PLAYWRIGHT_BASE_URL); las demás necesitan
// Supabase LOCAL con los datos de desarrollo y se omiten en cualquier otro caso, para no
// tocar nunca cuentas de la nube. DOM-04 lo levanta también en el CI.

const CUENTAS = [
  { correo: "admin@ejemplo.test", nombre: "Administrador de prueba", etiqueta: "Administrador" },
  { correo: "evaluador@ejemplo.test", nombre: "Evaluador de prueba", etiqueta: "Evaluador" },
  { correo: "consultor@ejemplo.test", nombre: "Consultor de prueba", etiqueta: "Consultor" },
] as const;
const [ADMIN, ...SIN_ADMIN] = CUENTAS;

/** Rutas que solo abre el administrador (CONTEXTO, sección 7). */
const SOLO_ADMIN = ["/admin/usuarios", "/admin/contenido", "/admin/contenido/normas/nueva"];
/** Rutas que abre cualquier rol con sesión. */
const PARA_TODOS = ["/", "/biblioteca", "/biblioteca/mapa", "/organizaciones", "/normas/demo-1"];
/** Todas las rutas de CONTEXTO, sección 8, con identificadores inventados. */
const INEXISTENTE = "00000000-0000-4000-8000-000000000000";
const TODAS_LAS_RUTAS = [
  ...PARA_TODOS,
  `/organizaciones/${INEXISTENTE}`,
  `/evaluaciones/${INEXISTENTE}`,
  "/tablero",
  `/tablero/${INEXISTENTE}`,
  `/reportes/${INEXISTENTE}/pdf`,
  `/reportes/${INEXISTENTE}/xlsx`,
  ...SOLO_ADMIN,
  "/sin-permiso",
];

// El aviso de Next también usa role="alert": se busca solo el del formulario.
const aviso = (page: Page) => page.locator("form [role=alert]");
/** Destino de una redirección: el servidor responde `/login` o una URL completa según quién la emite. */
const destinoDe = (respuesta: APIResponse) => new URL(respuesta.headers().location, "http://destino.invalido");
const sinPermiso = (page: Page) => page.getByRole("heading", { level: 1, name: "No tienes permiso" });

/** Entra y espera a llegar al inicio, para que lo siguiente ya cuente con la sesión. */
async function entrarAlInicio(page: Page, correo: string) {
  await entrar(page, correo);
  await expect(page).toHaveURL("/");
}

/** Destino del botón «Evaluar» de la ficha, llamado a mano y sin seguir la redirección. */
const evaluar = (peticiones: APIRequestContext) =>
  peticiones.post("/evaluaciones/nueva", { form: { norma: "demo-1" }, maxRedirects: 0 });

test.describe("sin sesión", () => {
  test("todas las rutas, menos /login, llevan a iniciar sesión", async ({ page }) => {
    for (const ruta of TODAS_LAS_RUTAS) {
      await page.goto(ruta);
      await expect(page, ruta).toHaveURL("/login");
    }
  });

  test("las escrituras sin sesión tampoco pasan", async ({ request }) => {
    const respuesta = await evaluar(request);
    expect(respuesta.status()).toBe(307);
    expect(destinoDe(respuesta).pathname).toBe("/login");
  });

  test("el formulario de acceso exige correo y contraseña", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: "Iniciar sesión" }).click();
    await expect(page).toHaveURL("/login");
    // Lo detiene el navegador (campos obligatorios vacíos): no se llega a pedir nada al servidor.
    await expect(page.locator("form input:invalid")).toHaveCount(2);
    await expect(aviso(page)).toHaveCount(0);
  });
});

test.describe("con Supabase local", () => {
  test.skip(!hayLocal, "Requiere Supabase local");

  // Cuentas propias para las pruebas que desactivan: así ninguna toca las de desarrollo
  // y el consultor puede usarse en paralelo en otras pruebas.
  const creadas: string[] = [];
  test.afterAll(async () => {
    await borrarCuentas(...creadas);
  });

  async function cuentaTemporal(quien: string) {
    const correo = `e2e-${quien}-${Date.now()}@ejemplo.test`;
    creadas.push(correo);
    const servicio = clienteServicio();
    const { data, error } = await servicio.auth.admin.createUser({
      email: correo,
      password: CLAVE,
      email_confirm: true,
    });
    if (error) throw error;
    return {
      correo,
      async desactivar() {
        const { error: fallo } = await servicio.from("usuarios").update({ activo: false }).eq("id", data.user.id);
        if (fallo) throw fallo;
      },
    };
  }

  test.describe("acceso", () => {
    for (const { correo, nombre, etiqueta } of CUENTAS) {
      test(`${etiqueta}: inicia sesión y ve su nombre y su rol`, async ({ page }) => {
        await entrarAlInicio(page, correo);
        const cabecera = page.getByRole("banner");
        await expect(cabecera.getByText(nombre)).toBeVisible();
        await expect(cabecera.getByText(etiqueta, { exact: true })).toBeVisible();
      });
    }

    test("una contraseña errónea muestra un mensaje y conserva el correo", async ({ page }) => {
      await entrar(page, "evaluador@ejemplo.test", "incorrecta");
      await expect(aviso(page)).toHaveText("Correo o contraseña incorrectos.");
      await expect(page.getByLabel("Correo")).toHaveValue("evaluador@ejemplo.test");
    });

    test("un correo que no existe recibe el mismo mensaje (no revela qué cuentas hay)", async ({ page }) => {
      await entrar(page, "nadie@ejemplo.test");
      await expect(aviso(page)).toHaveText("Correo o contraseña incorrectos.");
      await expect(page).toHaveURL("/login");
    });

    test("inicia sesión, la conserva y la cierra", async ({ page }) => {
      await entrarAlInicio(page, "evaluador@ejemplo.test");

      await page.goto("/login");
      await expect(page.getByText("Sesión iniciada como Evaluador de prueba")).toBeVisible();
      // Dentro de <main>: la cabecera tiene su propio botón de cierre.
      await page.getByRole("main").getByRole("button", { name: "Cerrar sesión" }).click();
      await expect(page.getByRole("button", { name: "Iniciar sesión" })).toBeVisible();

      for (const ruta of ["/", "/biblioteca", "/organizaciones"]) {
        await page.goto(ruta);
        await expect(page, ruta).toHaveURL("/login");
      }
    });

    test("una cuenta desactivada no entra", async ({ page }) => {
      const cuenta = await cuentaTemporal("desactivada");
      await cuenta.desactivar();
      await entrar(page, cuenta.correo);
      await expect(aviso(page)).toContainText("desactivada");
      await page.goto("/");
      await expect(page).toHaveURL("/login");
    });

    test("una cuenta que se desactiva con la sesión abierta pierde el acceso", async ({ page }) => {
      const cuenta = await cuentaTemporal("expulsada");
      await entrarAlInicio(page, cuenta.correo);

      await cuenta.desactivar();
      for (const ruta of ["/biblioteca", "/organizaciones"]) {
        await page.goto(ruta);
        await expect(page, ruta).toHaveURL("/login");
      }
    });
  });

  test.describe("permisos por rol", () => {
    test("el administrador abre todas las rutas de administración", async ({ page }) => {
      await entrarAlInicio(page, ADMIN.correo);
      for (const ruta of SOLO_ADMIN) {
        const respuesta = await page.goto(ruta);
        await expect(page, ruta).toHaveURL(ruta);
        expect(respuesta?.status(), ruta).toBe(200);
      }
    });

    for (const { correo, etiqueta } of SIN_ADMIN) {
      test(`${etiqueta}: las rutas de administración llevan a /sin-permiso`, async ({ page }) => {
        await entrarAlInicio(page, correo);
        // La última ruta tiene un identificador inventado: el rol se comprueba antes de buscar nada.
        for (const ruta of [...SOLO_ADMIN, `/admin/contenido/normas/${INEXISTENTE}`]) {
          await page.goto(ruta);
          await expect(page, ruta).toHaveURL("/sin-permiso");
          await expect(sinPermiso(page)).toBeVisible();
        }
      });
    }

    for (const { correo, etiqueta } of CUENTAS) {
      test(`${etiqueta}: abre lo que es para todos los roles`, async ({ page }) => {
        await entrarAlInicio(page, correo);
        for (const ruta of PARA_TODOS) {
          const respuesta = await page.goto(ruta);
          await expect(page, ruta).toHaveURL(ruta);
          expect(respuesta?.status(), ruta).toBe(200);
        }
      });
    }

    test("desde «sin permiso» se vuelve al inicio", async ({ page }) => {
      await entrarAlInicio(page, "consultor@ejemplo.test");
      await page.goto("/admin/usuarios");
      await expect(sinPermiso(page)).toBeVisible();
      await page.getByRole("link", { name: "Volver al inicio" }).click();
      await expect(page).toHaveURL("/");
    });

    // El servidor valida el rol aunque no haya botón: se llama al destino de «Evaluar» a mano.
    // Los permisos de las tablas los cubre tests/integration/rls.test.ts.
    test("el consultor no puede crear evaluaciones llamando al servidor", async ({ page }) => {
      await entrarAlInicio(page, "consultor@ejemplo.test");
      const respuesta = await evaluar(page.request);
      expect(respuesta.status()).toBe(303);
      expect(destinoDe(respuesta).pathname).toBe("/sin-permiso");
    });

    test("el evaluador sí pasa esa puerta: sin organización activa lo lleva a elegirla", async ({ page }) => {
      await entrarAlInicio(page, "evaluador@ejemplo.test");
      const respuesta = await evaluar(page.request);
      expect(respuesta.status()).toBe(303);
      const destino = destinoDe(respuesta);
      expect(destino.pathname).toBe("/organizaciones");
      expect(destino.searchParams.get("norma")).toBe("demo-1");
    });
  });

  test.describe("accesibilidad (RNF-07)", () => {
    // La pantalla de acceso vacía (claro y oscuro) la cubre smoke.spec.ts y la de usuarios usuarios.spec.ts.
    for (const esquema of ["light", "dark"] as const) {
      test(`el acceso con un error visible no tiene violaciones en modo ${esquema}`, async ({ page }) => {
        await page.emulateMedia({ colorScheme: esquema });
        await entrar(page, "evaluador@ejemplo.test", "incorrecta");
        await expect(aviso(page)).toBeVisible();
        expect(await violaciones(page)).toEqual([]);
      });

      test(`«sin permiso» no tiene violaciones en modo ${esquema}`, async ({ page }) => {
        await page.emulateMedia({ colorScheme: esquema });
        await entrarAlInicio(page, "consultor@ejemplo.test");
        await page.goto("/admin/usuarios");
        await expect(sinPermiso(page)).toBeVisible();
        expect(await violaciones(page)).toEqual([]);
      });
    }
  });
});
