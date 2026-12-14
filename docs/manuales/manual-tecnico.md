# Manual técnico: instalación y operación

| Campo | Valor |
|---|---|
| Proyecto | ISO-Guía 29110 (Aseguramiento de la Calidad del Software, ESPE) |
| Documento | Manual técnico de instalación y operación (RNF-05, RNF-06) |
| Responsables | Doménica y Saray (entregable 5) |
| Versión | 1.0, 14 de diciembre de 2026 |
| Versión descrita | Código de `main` en el commit `3a43e32` (13 de diciembre de 2026) |
| Estado | Terminado. Validado con la prueba de instalación de la sección 9 (DAN-08), que siguió el manual de principio a fin en un equipo nuevo |

## 1. Qué se instala

El sistema es una aplicación web (Next.js) que usa Supabase como base de datos, sistema de cuentas y almacén de archivos. Se puede instalar de dos maneras:

- **Local**, para desarrollar y probar: la base de datos corre en tu equipo con Docker. No toca la nube. Es la que describen las secciones 2 a 5.
- **En la nube**, para publicarlo: Supabase y Vercel. Es la sección 6 y la hace una sola persona del equipo.

## 2. Requisitos

| Programa | Versión | Para qué | Cómo comprobarlo |
|---|---|---|---|
| Node.js | 22.20 o superior (recomendado 24) | Ejecutar la aplicación y las pruebas | `node -v` |
| npm | El que trae Node | Instalar dependencias | `npm -v` |
| Git | Cualquiera reciente | Descargar el código | `git --version` |
| Docker Desktop (en Linux basta Docker Engine) | Cualquiera reciente, **abierto y en marcha** | Base de datos local (Supabase) | `docker --version` y que el icono de Docker indique que está en ejecución |
| Un navegador | Chrome, Edge o Firefox actuales | Usar el sistema | — |

Opcional: Python y *graphify*, que genera un mapa del código (ver `README.md`).

Los comandos de este manual se escriben para **Git Bash** (Windows) o para una terminal de Linux o macOS. En PowerShell, `cp` equivale a `Copy-Item`.

Puertos que usa la base local (`supabase/config.jsonc`): 54321 (API), 54322 (PostgreSQL), 54323 (panel Studio) y 54324 (correo de pruebas). La aplicación usa el 3000. Deben estar libres.

## 3. Instalación local, paso a paso

**Paso 1. Descargar el código.**

```bash
git clone https://github.com/domenicole/sistema-ISO-Gu-a-29110.git
cd sistema-ISO-Gu-a-29110
```

**Paso 2. Instalar las dependencias.** Usa `npm ci`, que instala exactamente las versiones de `package-lock.json`.

```bash
npm ci
```

**Paso 3. Instalar el navegador de las pruebas** (solo si vas a correr `npm run test:e2e`).

```bash
npx playwright install chromium
```

**Paso 4. Crear el archivo de variables.**

```bash
cp .env.example .env.local
```

`.env.local` no se sube al repositorio (el repositorio es público). Los valores se completan en el paso 6.

**Paso 5. Levantar la base de datos local.** Con Docker en marcha:

```bash
npm run db:start
```

La primera vez descarga las imágenes de Docker, así que tarda más. Crea la base con las migraciones de `supabase/migrations/` y los datos de desarrollo de `supabase/seed.sql`. Al terminar imprime las direcciones y las claves locales. Para volver a verlas:

```bash
npx supabase status -o env
```

**Paso 6. Completar `.env.local`.** Copia estos tres valores de la salida del paso anterior. Las claves de la base local son de desarrollo y no son secretas.

| Variable en `.env.local` | Valor que imprime Supabase |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `API_URL` (empieza por `http://127.0.0.1`) |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `PUBLISHABLE_KEY` |
| `SUPABASE_SECRET_KEY` | `SECRET_KEY` |

`SUPABASE_SECRET_KEY` solo se usa en el servidor. Nunca lleva el prefijo `NEXT_PUBLIC_`.

Completa el archivo **antes** de `npm run build`: Next.js incrusta las variables `NEXT_PUBLIC_*` al compilar y, si faltan, todas las páginas responden 500.

**Paso 7. Cargar el contenido real de las normas.** La base local trae solo una norma de ejemplo (`DEMO-1`). Para cargar las normas de `content/iso-29110/`:

```bash
npm run content:import
```

Este comando escribe en la base a la que apunte `.env.local`. Antes de ejecutarlo comprueba que `NEXT_PUBLIC_SUPABASE_URL` empiece por `http://127.0.0.1`. La importación es repetible: actualiza por código. En las normas que vienen de un JSON sobrescribe lo cambiado desde administración y borra los apartados e ítems que no estén en el archivo, salvo los ítems con respuestas.

Al terminar imprime «Familia ISO/IEC 29110: 14 normas», una línea por norma con sus apartados e ítems, y «Importación terminada». Con el contenido actual de `main` son las **14 normas** de la familia.

**Paso 8. Iniciar la aplicación.**

```bash
npm run dev
```

Abre <http://localhost:3000>. Sin sesión, el sistema te lleva a la pantalla de acceso.

## 4. Primer ingreso y comprobación

La base local trae tres cuentas de prueba, una por rol. Existen **solo en la base local y en el CI**; nunca se crean en la nube.

| Correo | Rol | Contraseña |
|---|---|---|
| `admin@ejemplo.test` | Administrador | `Local-29110` |
| `evaluador@ejemplo.test` | Evaluador | `Local-29110` |
| `consultor@ejemplo.test` | Consultor | `Local-29110` |

La instalación local es correcta si:

1. `http://localhost:3000` muestra la pantalla «ISO-Guía 29110» con el botón «Iniciar sesión».
2. Con `admin@ejemplo.test` entras y ves «Hola, Administrador de prueba».
3. En el menú aparece el grupo «Administración» con «Contenido» y «Usuarios» (el evaluador y el consultor no lo ven).
4. «Biblioteca» lista las normas importadas en el paso 7.
5. Con `consultor@ejemplo.test`, escribir `/admin/usuarios` en la dirección te lleva a «No tienes permiso».

## 5. Pruebas automáticas

| Comando | Qué hace |
|---|---|
| `npm run lint` | Estilo y reglas de capas |
| `npm run typecheck` | Tipos de TypeScript |
| `npm run test` | Pruebas unitarias y de integración (Vitest) |
| `npm run test:e2e` | Pruebas de extremo a extremo en un navegador (Playwright) |
| `npm run verify` | Todo lo anterior y la compilación (`npm run build`) |

Las pruebas de integración y las de extremo a extremo necesitan la base local **y** sus variables en el entorno. **Sin ellas se omiten en silencio** y el resultado parece correcto sin haber probado nada. Para ejecutarlas completas (Git Bash, con la base local en marcha y el puerto 3000 libre):

```bash
eval "$(npx supabase status -o env | grep -E '^(API_URL|PUBLISHABLE_KEY|SECRET_KEY)=')"
export NEXT_PUBLIC_SUPABASE_URL=$API_URL NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=$PUBLISHABLE_KEY SUPABASE_SECRET_KEY=$SECRET_KEY
CI=1 npm run verify
```

`CI=1` es necesario. Con esa variable, Playwright prueba la compilación de producción (`npm run start`) con un solo proceso y un reintento, igual que el CI de GitHub, que la define por su cuenta. Sin ella prueba contra `npm run dev`, que compila cada página la primera vez que se abre, y ejecuta varias pruebas en paralelo: muchas agotan el tiempo de espera aunque el sistema funcione (sección 9). Para repetir solo las E2E: `CI=1 npm run test:e2e`.

Resultado esperado con el código de `main` del 13 de diciembre de 2026: Vitest con 342 pruebas aprobadas y ninguna omitida, y Playwright con 100 aprobadas. La primera vez tarda unos 10 minutos.

Después de un cambio de migraciones, recrea la base antes: `npm run db:reset`.

El reporte HTML de Playwright queda en `playwright-report/`. Se abre con `npx playwright show-report`.

Las pruebas solo escriben en la base local. Las que tocan cuentas comprueban primero que la URL empiece por `http://127.0.0.1`.

## 6. Instalación en la nube

La hace una sola persona del equipo (Doménica). Necesita cuentas en Supabase, Vercel y GitHub.

### 6.1 Base de datos (Supabase)

1. Crear un proyecto en Supabase. En «Project Settings → API Keys» están la URL del proyecto, la clave publicable y la clave secreta.
2. Enlazar el proyecto y revisar qué se aplicaría, **sin aplicar**:

   ```bash
   npx supabase link --project-ref <referencia-del-proyecto>
   npx supabase db push --remote --dry-run
   ```

3. Si la lista es la esperada (las 6 migraciones de `supabase/migrations/`), aplicarlas:

   ```bash
   npx supabase db push --remote
   ```

   Sin `--remote`, la CLI actúa sobre la base **local**. No se usa `--include-seed`: los datos de desarrollo nunca van a la nube.
4. Crear la primera cuenta de administrador. Cada cuenta nueva nace como consultor y solo un administrador puede subirle el rol, así que la primera se crea **fuera de la aplicación**:
   1. En el panel de Supabase, sección «Authentication», añadir el usuario con su correo y contraseña, marcado como confirmado (sin enviar invitación). Los nombres exactos de los botones pueden variar entre versiones del panel.
   2. El disparador `al_crear_cuenta` le crea su perfil en la tabla `usuarios` con el rol `consultor`. Como nombre visible toma lo que va antes de la @ del correo.
   3. En el editor de tablas del panel, cambiar en la tabla `usuarios` la columna `rol` a `administrador` y, si se quiere, la columna `nombre`.
   4. Entrar al sistema con esa cuenta: debe ver el grupo «Administración». Las cuentas siguientes se crean desde `/admin/usuarios`.

   El procedimiento se comprobó el 14 de diciembre de 2026 en la base local. La cuenta se creó confirmada con la API de administración de Auth, que es la operación que ejecuta el panel. El perfil nació como consultor y, después de cambiar el rol, la cuenta entró, vio «Administración» y abrió `/admin/usuarios`.

   **En este proyecto.** Doménica creó la primera cuenta de administrador de la nube el 5 de diciembre de 2026 desde el panel de Supabase. En «Authentication → Users → Add user → Create new user» ingresó el correo y la contraseña, con «Auto Confirm User» marcado. Después, en «SQL Editor», asignó el rol y el nombre del perfil:

   ```sql
   update public.usuarios set rol = 'administrador', nombre = 'Nombre visible'
   where correo = 'correo-de-la-cuenta';
   ```

   Una consulta de solo lectura del 11 de diciembre de 2026 mostró que la cuenta no se creó desde `/admin/usuarios`, que quedó confirmada sin invitación y que su rol se cambió después.
5. Cargar el contenido: poner en `.env.local` los datos **de la nube**, comprobar que la URL sea la del proyecto y ejecutar `npm run content:import`.

### 6.2 Aplicación (Vercel)

1. Importar el repositorio de GitHub como proyecto nuevo en Vercel. La región se fija en `vercel.json` (`pdx1`).
2. En «Settings → Environment Variables» crear `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` y `SUPABASE_SECRET_KEY`, con los valores de la nube.
3. Al fusionar en `main`, Vercel compila y publica solo.

### 6.3 Mantener activa la base (GitHub Actions)

En «Settings → Secrets and variables → Actions» del repositorio, crear los secretos `SUPABASE_URL` y `SUPABASE_PUBLISHABLE_KEY`. El workflow «Mantener Supabase activo» consulta la base una vez al día. Se puede ejecutar a mano desde la pestaña «Actions» para comprobar que funciona.

### 6.4 Cuentas del docente

Se crean desde `/admin/usuarios` con el rol consultor. **La contraseña no se escribe en el repositorio:** se envía por Moodle (CONTEXTO, sección 12).

## 7. Operación

| Tarea | Cómo |
|---|---|
| Crear o desactivar cuentas, cambiar roles | `/admin/usuarios` (administrador). Siempre debe quedar un administrador activo |
| Agregar, editar o quitar normas, apartados e ítems | `/admin/contenido` (administrador) |
| Cargar contenido desde JSON | `npm run content:import`, con `.env.local` apuntando a la base de destino. Sobrescribe lo editado en administración (paso 7) |
| Comprobar los enlaces oficiales | `npm run content:links`. Los sitios de ISO bloquean a los lectores automáticos: los bloqueados se abren a mano |
| Recrear la base local | `npm run db:reset` |
| Apagar la base local | `npm run db:stop` |
| Regenerar los tipos de la base | `npm run db:types` |
| Cambiar el esquema | Nueva migración en un pull request. Solo Doménica la aplica a la nube |

Un JSON de contenido fusionado a `main` **no actualiza producción** por sí solo: quien tiene las claves de la nube debe ejecutar `npm run content:import`.

## 8. Solución de problemas

| Síntoma | Causa probable | Qué hacer |
|---|---|---|
| `npm run db:start` falla al conectarse a Docker | Docker Desktop no está abierto | Abrir Docker Desktop, esperar a que indique que está en marcha y repetir |
| Un puerto está ocupado (54321, 54322, 54323, 3000) | Otro programa o una base local anterior lo usa | Cerrar el programa, o `npm run db:stop` si es una base de este proyecto |
| `Falta la variable NEXT_PUBLIC_SUPABASE_URL…` | `.env.local` no existe o está incompleto | Repetir los pasos 4 y 6 |
| La aplicación muestra datos de la nube cuando esperabas la local | Next.js lee `.env.development.local` antes que `.env.local` en desarrollo, y un archivo olvidado manda | Revisar si existe `.env.development.local` y qué URL contiene |
| Las pruebas de integración o E2E aparecen como omitidas | Faltan las variables de la base local en el entorno | Exportarlas como indica la sección 5 |
| Muchas pruebas E2E fallan por tiempo de espera (*timeout*) aunque el sistema funciona | Se ejecutaron sin `CI=1`: Playwright usa `npm run dev`, que compila cada página al abrirla, y corre varias pruebas en paralelo | Repetir con `CI=1 npm run verify` o `CI=1 npm run test:e2e` (sección 5) |
| Después de `npm run build`, todas las páginas responden 500 con «Falta la variable NEXT_PUBLIC_SUPABASE_URL…» aunque `.env.local` ya esté completo | Se compiló antes de completar `.env.local`. Next.js incrusta las variables `NEXT_PUBLIC_*` al compilar | Completar `.env.local` (paso 6) y volver a ejecutar `npm run build` |
| `npm run content:import` rechaza un archivo | El JSON no cumple el formato | Leer el mensaje: indica el archivo y el campo. No se importa nada hasta corregirlo |
| La pantalla de acceso dice «Correo o contraseña incorrectos» con la cuenta de prueba | La base local no se creó con el seed | `npm run db:reset` |
| La pantalla de acceso dice «Tu cuenta está desactivada» | Un administrador desactivó la cuenta | Pedirle que la reactive en `/admin/usuarios` |
| En Windows, la prueba `biblioteca.spec.ts` («contenido real de content/») falla con `spawnSync npx ENOENT` | En Windows `npx` es `npx.cmd` y la prueba lo llamaba sin extensión | Corregido en el commit `e3ef39b` (JEA-08), que ya está en `main`. Si aparece, falta actualizar el código con `git pull` |
| `npm run db:start` falla por una imagen de PostgREST que no existe, después de ejecutar `supabase link` | `supabase link` deja `supabase/.temp/rest-version` con una versión sin imagen. Ocurrió en el equipo de Doménica | Renombrar ese archivo (por ejemplo a `rest-version.apartado`). La carpeta `supabase/.temp` no se sube a Git |
| En Windows, `graphify` dice «Permission denied» o «Una directiva de Control de aplicaciones bloqueó este archivo» | Smart App Control bloquea `graphify.exe`, que no está firmado | Ejecutarlo con el Python de su entorno: `"%APPDATA%\uv\tools\graphifyy\Scripts\python.exe" -m graphify <comando>`. Comprobado en el equipo de Doménica. No es necesario para usar el sistema |

## 9. Registro de la prueba de instalación (DAN-08, RNF-06)

El manual se da por validado cuando una persona distinta de quien lo escribió lo sigue **sin ayuda** y deja el resultado aquí, con la fecha real.

| Dato | Valor |
|---|---|
| Quién instaló | Danny Ayuquina, en su propio equipo, siguiendo solo el texto de este manual |
| Fecha | 13 de diciembre de 2026. Repetición de la sección 5 corregida: 14 de diciembre de 2026 |
| Sistema operativo | Windows 11 Pro 10.0.26300, con Git Bash |
| Versión de Node.js | 24.15.0 (npm 11.12.1). Además: Git 2.53.0, Docker 29.8.2 y Supabase CLI 3.5.0 |
| Pasos que se siguieron sin ayuda | Sección 3, pasos 1 a 8, en un clon nuevo de GitHub (`main`, commit `3a43e32`) y con la base local recreada desde cero. `npm ci` instaló 509 paquetes en 2 min, `npm run db:start` aplicó las 6 migraciones y el seed en 43 s, `npm run content:import` cargó **14 normas** y `npm run dev` llevó a `/login`. Después se siguieron las secciones 4 y 5 |
| ¿Se cumplieron los 5 puntos de la sección 4? | Sí, los 5. Además, el evaluador y el consultor no ven el grupo «Administración» |
| ¿Pasó `npm run verify` con la base local? | **Sí, con el comando de la sección 5 (`CI=1 npm run verify`)**, el 14 de diciembre de 2026: lint, tipos, Vitest (342 pruebas aprobadas, ninguna omitida), compilación y Playwright (100 aprobadas), en 6 min. El 13 de diciembre, con el texto anterior del manual, que no indicaba `CI=1`, Playwright dio 55 aprobadas, 23 fallidas por tiempo de espera y 22 sin ejecutar (problema 1) |
| Problemas encontrados y cómo se corrigió el manual | Los cuatro de la lista siguiente. Los tres primeros ya están corregidos en este manual (versión 1.0) |

Problemas encontrados y corrección:

1. **Sección 5: `npm run verify` necesitaba `CI=1`.** Sin esa variable, Playwright prueba contra `npm run dev`, que compila cada página la primera vez que se abre, y ejecuta varias pruebas en paralelo; por eso se agotaba el tiempo. **Corregido:** la sección 5 indica `CI=1 npm run verify` y explica por qué, y la sección 8 incluye el síntoma. Con el texto corregido, `verify` pasó completo.
2. **Paso 7: el número de normas había cambiado.** Decía 12; la importación muestra 14. **Corregido** en el paso 7.
3. **Compilación para producción.** Si se ejecuta `npm run build` antes de completar `.env.local`, todas las páginas responden 500 con «Falta la variable NEXT_PUBLIC_SUPABASE_URL…», porque Next.js incrusta las variables `NEXT_PUBLIC_*` al compilar. Ocurrió en la prueba con el README del 7 de diciembre. **Corregido:** fila nueva en la sección 8.
4. **No se midió la descarga inicial de Docker.** Las imágenes de Supabase ya estaban en el equipo, así que no se pudo cronometrar lo que dice el paso 5 («la primera vez descarga las imágenes»). No requiere cambios en el manual.

**Resultado:** el manual queda validado. Siguiéndolo sin ayuda, el sistema se instala en Windows, pasa la comprobación de la sección 4 y la batería completa de pruebas de la sección 5 (RNF-06).

## 10. Comandos de referencia

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo (puerto 3000) |
| `npm run build` y `npm run start` | Compilación y ejecución de producción |
| `npm run lint` y `npm run typecheck` | Estilo, reglas de capas y tipos |
| `npm run test`, `npm run test:coverage` y `npm run test:watch` | Pruebas unitarias y de integración |
| `CI=1 npm run test:e2e` | Pruebas de extremo a extremo contra la compilación de producción. Con `PLAYWRIGHT_BASE_URL=https://…` se ejecutan contra un despliegue |
| `CI=1 npm run verify` | Estilo, tipos, pruebas, compilación y E2E, con las variables de la base local exportadas (sección 5) |
| `npm run db:start`, `npm run db:stop` y `npm run db:reset` | Base local: levantar, apagar y recrear |
| `npm run db:types` | Regenerar los tipos de la base |
| `npm run content:import` | Cargar el contenido de `content/` en la base de `.env.local` |
| `npm run content:links` | Revisar los enlaces oficiales |
| `npm run graph` | Actualizar el mapa del código (graphify, opcional) |
