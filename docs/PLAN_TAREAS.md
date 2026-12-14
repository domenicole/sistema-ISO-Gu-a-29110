# ISO-Guía 29110 · Plan de tareas por integrante

Contexto, contratos y reglas: [`CONTEXTO.md`](CONTEXTO.md). Instalación: [`../README.md`](../README.md).

## Cómo usar este plan con Claude Code

Cada integrante abre Claude Code en la raíz del repositorio y pega esto, con su nombre:

```text
Soy <Nombre> del proyecto ISO-Guía 29110. Lee CLAUDE.md, docs/CONTEXTO.md y mi sección
en docs/PLAN_TAREAS.md. Comprueba que git config user.name y user.email sean los míos.
Dime qué tarea me toca según las casillas y trabaja en ella (una a la vez): crea la rama,
implementa, escribe las pruebas, corre /simplify y npm run verify antes de hacer commit, y
muéstrame los commits antes de hacerlos. No toques carpetas de otras personas sin decírmelo.
```

## Calendario (trabajo en paralelo)

| Día | Doménica | Jeancarlo | Saray | Danny | Meta del día |
|---|---|---|---|---|---|
| Sáb 5 | DOM-01, 02, 03 | JEA-01, 02 | SAR-01 | DAN-01 | Base, login y contratos en `main` |
| Dom 6 | DOM-04, 05, 06 | JEA-03, 04, 09 (requisitos) | SAR-02, 03, 06 (5-1-2) | DAN-02, 03, 06 (2 normas) | Primer despliegue; M1 a M4 navegables |
| Lun 7 | DOM-07 | JEA-05, 06, 07 | SAR-04, 05, 06 | DAN-04, 05, 06, 08 (casos) | **M1 a M7 completos y contenido cargado** |
| Mar 8 | DOM-08, 09 | JEA-08, 09 | SAR-07, 08 | DAN-07, 08 | Pruebas, documentos, `v1.0` a las 18:00 |
| Mié 9 | Entrega | Entrega | Entrega | Entrega | Acta firmada, ensayo, entrega y exposición |

- **Sincronización diaria de 15 minutos** cada noche: se anota el acta y el reporte de avance (Saray).
- **Si hay atraso:** primero M1 a M5 (sin ellos no se aprueba), luego M7 y M6.
- Parejas de revisión: Doménica ↔ Jeancarlo, Saray ↔ Danny.

### Dependencias

```
DOM-01 (subir la base) ─┬─> JEA-01, JEA-02, SAR-01, DAN-01   (arrancan a la vez)
DOM-02 (esquema+datos) ─┼─> JEA-02 (importar), SAR-02, SAR-03, DAN-02
DOM-03 (login)         ─┼─> DOM-04, DOM-05, protección de páginas
DAN-01 (cálculo)       ─┼─> SAR-03, SAR-05, DAN-02
JEA-02 (servicio)      ─┴─> JEA-03, JEA-04, SAR-03
```
Nadie queda esperando: el contenido JSON y los documentos no dependen del código.

## Balance

| Integrante | Código | Normas | Documentos | Commits previstos |
|---|---|---|---|---|
| Doménica | Base, BD, RLS, login, usuarios, despliegue | 4 | Diseño, E-R, manual técnico, configuración | 20 |
| Jeancarlo | Estructura UI, M1, M2, M3, admin de contenido | 4 | Requisitos, trazabilidad, mantenimiento, diapositivas | 20 |
| Saray | Organizaciones, M4, evidencias, historial | 2 (incluye 5-1-2, la más extensa) | Gestión GP, manual de usuario, ensamblaje | 20 |
| Danny | Cálculo, M5, M6, brechas | 4 | Pruebas, portabilidad, reporte ejemplo, aceptación | 20 |

Los 20 commits son una referencia de equilibrio, no una cuota para rellenar: si una tarea necesita más o menos, está bien. Nada de commits vacíos.

---

## Doménica · Plataforma, seguridad y despliegue

### DOM-01 · Configuración base del repositorio
- [x] Sáb 5 · Desbloquea a todo el equipo
- **Hecho:** Next.js + TypeScript, capas con reglas ESLint, Vitest, Playwright, CI en verde, `supabase init`, skills (graphify, Vercel best practices), contexto, plan, README y colaboradores en GitHub.
- Terminado cuando: el CI pasa en `main` y las 3 personas pueden clonar y hacer push.
- Commits (4):
  1. `chore: base Next.js con TypeScript y estructura por capas (DOM-01)`
  2. `chore: skills de Claude Code, graphify y Vercel (DOM-01)`
  3. `test: configuración de Vitest, Playwright y CI (DOM-01)`
  4. `docs: contexto general, plan de tareas y README (DOM-01)`

### DOM-02 · Esquema de base de datos y datos de desarrollo
- [x] Sáb 5 (prioridad 1) · Desbloquea JEA-02, SAR-02, SAR-03, DAN-02
- Archivos: `supabase/migrations/`, `supabase/seed.sql`, `src/lib/supabase/`
- Qué hacer:
  - **Paso manual:** crear el proyecto en Supabase (región *East US*; Data API **activada**, exposición automática de tablas **desactivada**, RLS automático **activado**), desactivar el registro público y compartir las claves por canal privado.
  - En la migración: `enable row level security`, `grant` explícitos y políticas de **lectura** para `authenticated` (ver «Acceso a la base» en la sección 6 del contexto).
  - Migración con las 9 tablas de la sección 6 del contexto, claves foráneas, `check` y únicos.
  - Trigger que crea la fila en `usuarios` al crear una cuenta en Auth.
  - Datos de desarrollo: 1 familia, 1 norma con 2 apartados y 6 ítems, 1 organización, 1 evaluación con respuestas, un usuario por rol (claves solo para local).
  - Clientes Supabase de servidor con `@supabase/ssr` y tipos generados.
  - Aplicar la migración en la nube (`npx supabase db push --remote`; sin `--remote` va a la base local).
- Terminado cuando: `npm run db:reset` deja la base lista desde cero y la nube tiene el mismo esquema.
- Commits (3): `feat(db): esquema inicial` · `feat(db): datos de desarrollo` · `feat(lib): clientes de Supabase y tipos`

### DOM-03 · Autenticación y roles (RNF-03)
- [x] Sáb 5 · Depende de DOM-02
- Archivos: `src/app/login/`, `src/services/auth.ts`, `src/proxy.ts`
- Qué hacer:
  - Login y cierre de sesión con Supabase Auth; registro público desactivado.
  - `src/proxy.ts` (en Next 16 reemplaza a `middleware`; leer su doc en `node_modules/next/dist/docs/`) para refrescar sesión y exigirla salvo en `/login`.
  - `getUsuarioActual` y `requireRol` según el contrato.
  - Ajustar la prueba de humo, porque `/` pasará a exigir sesión.
- Terminado cuando: sin sesión todo redirige a `/login`; un usuario inactivo no entra; credenciales erróneas muestran un mensaje claro.
- Commits (2): `feat(auth): inicio y cierre de sesión` · `feat(auth): protección de rutas y verificación de rol`

### DOM-04 · Políticas RLS y almacenamiento de evidencias
- [x] Dom 6 (primera tarea del día: desbloquea las escrituras de SAR-02, SAR-03 y JEA-06) · Depende de DOM-02, DOM-03
- Archivos: `supabase/migrations/`, `tests/integration/rls.test.ts`, `.github/workflows/ci.yml`
- **Para el equipo:** al traer `main`, `npm run db:reset`. Cómo se comportan los permisos: «Acceso a la base» en la sección 6 del contexto.
- **Tras fusionar:** aplicar las migraciones en la nube (`npx supabase db push --remote`).
- Qué hacer:
  - Completar las políticas RLS de todas las tablas, incluidas las de escritura, según la matriz de roles (sección 7). También la lectura debe exigir una cuenta **activa**.
  - Bucket **privado** `evidencias` con límite de tamaño (5 MB) y tipos permitidos.
  - Impedir en la base que una respuesta use un ítem de una norma distinta a la de su evaluación.
  - Pruebas de integración por rol; levantar Supabase en el CI (`supabase start`).
- Terminado cuando: un consultor no puede escribir **ni llamando la API directamente**; un anónimo no lee nada.
- Commits (2): `feat(db): políticas RLS por rol con pruebas` · `feat(db): bucket privado de evidencias`

### DOM-05 · Administración de usuarios (M7, RF-15)
- [x] Dom 6 · Depende de DOM-03, JEA-01
- Archivos: `src/app/admin/usuarios/`, `src/services/usuarios.ts`, `src/repositories/usuarios.ts`
- **Tras fusionar:** aplicar la migración en la nube. La aplicación necesita `SUPABASE_SECRET_KEY` en el servidor para crear cuentas.
- Qué hacer: listar, crear, cambiar rol, activar y desactivar. La clave secreta solo se usa en el servidor (`server-only`).
- Terminado cuando: solo un administrador accede; no puede quitarse a sí mismo el rol si es el único.
- Commits (1): `feat(admin): gestión de usuarios y roles`

### DOM-06 · Despliegue (entregable 2)
- [x] Dom 6 (primer despliegue temprano) · Cierre Mar 8
- **Hecho (Sáb 5):** desplegado en <https://iso-guia-29110.vercel.app>; migraciones hasta `ultimo_administrador` aplicadas en la nube; región (`vercel.json`) y tarea programada en el repositorio.
- **Hecho (Dom 6):** migración `latido` aplicada en la nube.
- **Hecho (Dom 6):** secretos `SUPABASE_URL` y `SUPABASE_PUBLISHABLE_KEY` creados en GitHub.
- **Hecho (Dom 6):** «Mantener Supabase activo» ejecutado a mano (Actions → Run workflow) y terminó en verde.
- **POR VERIFICAR:** que una consulta diaria basta para que Supabase no pause el proyecto (observarlo más de 7 días). GitHub desactiva las tareas programadas tras 60 días sin actividad en el repositorio.
- Comprobado: cada fusión a `main` se despliega (estado «Vercel» en GitHub) y las pruebas que no necesitan base pasan contra la URL.
- **Hecho (Dom 6):** importadas a la nube las 8 normas que ya tienen JSON (1-1, 1-2, 2-1, 3-1, 3-2, 4-1, 5-1-1 y 5-1-3: 32 apartados y 79 ítems).
- **Hecho (Vie 11):** migración `evaluaciones_cerradas` (SAR-05) aplicada en la nube; `npx supabase db push --remote --dry-run` responde «Remote database is up to date».
- **Hecho (Vie 11):** importadas a la nube las 4 normas de DAN-06 (5-3, 5-4, 5-6-1 y 5-6-2). La nube tiene 12 normas y 108 ítems. Sus JSON tienen `enlaceVerificadoEl` en `null` hasta que Danny abra los enlaces a mano: al fusionar esa fecha hay que repetir la importación.
- **Hecho (Dom 13):** importadas a la nube la 5-1-2 y la 5-1-4, y de nuevo las 4 de DAN-06. La nube tiene 14 normas, 57 apartados y 190 ítems, sin diferencias con `content/`.
- **Hecho (Dom 6):** cuenta de prueba del docente (rol consultor) creada desde `/admin/usuarios`; la clave no está en el repositorio.
- Qué hacer:
  - **Paso manual:** importar el repo en Vercel con la cuenta dueña (`domenicole`) y cargar las 3 variables de `.env.example`.
  - En Vercel, elegir la región de funciones de Portland (`pdx1`): Supabase está en `us-west-2` (RNF-04).
  - `.github/workflows/keep-alive.yml`: consulta programada para que Supabase no se pause.
  - Importar el contenido a la nube y crear el usuario de prueba del docente (clave fuera del repo).
- Terminado cuando: la URL funciona, cada merge a `main` despliega y Playwright pasa contra la URL.
- Commits (1): `ci: despliegue y actividad programada de Supabase`

### DOM-07 · Contenido: 1-1, 1-2, 2-1, 3-1
- [x] Lun 7 · Enlaces verificados el 2026-12-06: 1-1 y 1-2 gratuitas, 2-1 y 3-1 de pago. Redactadas con las vistas previas públicas de VDE Verlag (ISO bloquea la lectura automática); las cláusulas que la vista previa no incluye no se usaron en los ítems.
- **Ediciones (Dom 6):** la búsqueda del catálogo de ISO confirma que la 2-1 sigue publicada como 2015 con la enmienda 1:2022 (actualiza referencias y mejoras editoriales); la enmienda 2 («eliminar definiciones no usadas») está en desarrollo, sin publicar, y no cambia el contenido de la ficha. Para 1-1, 1-2 y 3-1 no aparece ninguna edición posterior en los catálogos consultados.
- Archivos: `content/iso-29110/29110-{1-1,1-2,2-1,3-1}.json`
- Terminado cuando: formato válido, introducción propia con fuentes, ≥ 5 ítems, enlace verificado y tipo de acceso.
- Commits (4): uno por norma, `content: ficha y lista 29110-X-Y`

### DOM-08 · Pruebas E2E de acceso por rol
- [x] Mar 8 · Hecho el Dom 6: 24 pruebas que pasan contra Supabase local (también repetidas junto a `usuarios` y `estructura`). Las 3 de «sin sesión» no usan la base y sirven contra un despliegue. POR VERIFICAR: el resultado en el CI al abrir el PR.
- **Aviso (Dom 6):** en Windows falla `biblioteca.spec.ts` («contenido real de content/») con `spawnSync npx ENOENT`: allí `npx` es `npx.cmd`. No es de DOM-08; lo corrige quien tenga esa prueba (JEA).
- Archivos: `tests/e2e/auth.spec.ts`
- Qué probar: login correcto e incorrecto, redirecciones, cada rol frente a rutas prohibidas, accesibilidad del login y de usuarios.
- Commits (1): `test(e2e): acceso y permisos por rol`

### DOM-09 · Documentos técnicos
- [x] Mar 8
- Archivos: `docs/informe/{arquitectura,modelo-datos,justificacion}.md`, `docs/evidencias/{08-diseno-software,06-respaldo,14-configuracion}.md`, `docs/manuales/manual-tecnico.md`
- Qué hacer: diseño arquitectónico y detallado (IS.3), diagrama E-R con cambios justificados, justificación tecnológica, manual de instalación paso a paso, respaldo del repositorio (GP.2: `git bundle` guardado fuera de GitHub, con fecha), etiqueta `v1.0` y versiones (IS.6).
- Terminado cuando: Danny instala siguiendo solo el manual (DAN-08); PDF del manual en `docs/entregables/`.
- **Avance (Vie 11):** borradores de los 7 documentos y de las 4 figuras (`docs/informe/figuras/`, PNG con su fuente), redactados a partir del código. Ya están actualizados contra `main` (`f1f77d6`): estado de implementación con tablero, reportes, cálculo e historial, la migración `evaluaciones_cerradas` y la auditoría de configuración (CI, Vercel y migraciones comprobados). Faltan: revisión de Jeancarlo (registro en la evidencia 08), prueba de instalación de Danny (DAN-08, registro en el manual, sección 9), respaldo (`git bundle`) y etiqueta `v1.0` tras la última fusión (SAR-06) y el PDF del manual en `docs/entregables/`. POR VERIFICAR: el método exacto con que se creó el primer administrador en la nube (manual, sección 6.1). La base muestra que se creó el 5 de diciembre fuera de `/admin/usuarios`; falta que quien lo hizo confirme cómo. **Avance (Dom 13):** revisión de Jeancarlo recibida y correcciones aplicadas (falta su conformidad); respaldo intermedio hecho. **Avance (Lun 14):** manual técnico terminado (versión 1.0) y su PDF en `docs/entregables/manual-tecnico.pdf`, con el formato del informe técnico. Se corrigieron los problemas que encontró la prueba de instalación (sección 5 con `CI=1`, 14 normas, dos filas nuevas en solución de problemas) y, con el texto corregido, `CI=1 npm run verify` pasó completo en un clon nuevo (Vitest 342, Playwright 100). El alta del primer administrador de la sección 6.1 se comprobó en la base local; el método usado en la nube quedó registrado en la sección 6.1 del manual. **Hecho (Lun 14):** conformidad de Jeancarlo (PR #38), etiqueta `v1.0` sobre `2782dba` y respaldo de la entrega verificado.
- Commits (2): `docs: diseño de software, modelo de datos y justificación` · `docs: manual técnico, respaldo y configuración`

---

## Jeancarlo · Biblioteca, fichas y contenido

### JEA-01 · Estructura de la aplicación y componentes base
- [x] Sáb 5 (prioridad 1) · Depende de DOM-01 · Desbloquea las pantallas de todos
- Archivos: `src/app/layout.tsx`, `src/app/page.tsx`, `src/components/ui/`
- Qué hacer: cabecera y navegación con **todas** las rutas de la sección 8 (para que nadie más edite el layout), componentes Button, Input, Select, Card, Badge, Table; enlace «saltar al contenido», foco visible, contraste en claro y oscuro, estados de carga y error. La cabecera muestra el nombre y rol (`getUsuarioActual`) y `<BotonSalir />` (DOM-03).
- Terminado cuando: se navega solo con teclado y axe no reporta violaciones.
- Commits (2): `feat(ui): estructura y navegación principal` · `feat(ui): componentes base accesibles`

### JEA-02 · Esquema de contenido, servicio e importador
- [x] Sáb 5 (esquema primero) · Importador depende de DOM-02
- Archivos: `src/domain/contenido.ts`, `scripts/importar-contenido.ts`, `src/{services,repositories}/contenido.ts`, `tests/unit/contenido.test.ts`, `content/iso-29110/familia.json`
- Qué hacer:
  - Esquema Zod del formato de la sección 9.
  - Prueba que valida **todos** los JSON de `content/`: así el CI avisa si alguien rompe el formato.
  - `npm run content:import`: carga idempotente (por `codigo`), sin borrar evaluaciones. Se ejecuta con `tsx --conditions=react-server --env-file=.env.local` para reutilizar `crearClienteAdmin()`; los repositorios que use el importador reciben el cliente como parámetro.
  - Funciones del contrato `listarFamilias`, `listarNormas`, `obtenerNorma`.
- Terminado cuando: importar dos veces no duplica y un JSON inválido falla indicando archivo y campo.
- Commits (2): `feat(content): esquema y validación de normas` · `feat(content): importador y servicio de contenido`

### JEA-03 · Biblioteca: índice y buscador (M1, RF-01)
- [x] Dom 6 · **Hecho (Dom 13):** con los 14 JSON en `main`, las 14 partes aparecen en sus 4 grupos (2 visión general, 2 perfiles, 2 evaluación y certificación, 8 guías) y el buscador encuentra cada una por su código (`biblioteca.spec.ts`, «contenido real de content/»)
- Archivos: `src/app/biblioteca/`
- Qué hacer: índice agrupado por tipo, navegación por capítulos (anterior y siguiente), buscador por palabra clave en título, propósito, introducción e ítems; sin distinguir tildes ni mayúsculas.
- Terminado cuando: aparecen las 14 partes en los 4 grupos y la búsqueda sin resultados lo indica.
- Commits (2): `feat(m1): índice por grupos y navegación por capítulos` · `feat(m1): buscador por palabra clave`

### JEA-04 · Ficha y acceso al documento (M2, M3, RF-02, RF-04)
- [x] Dom 6 · **Hecho (Dom 13):** las 14 fichas abren con todos sus campos, cargan en menos de 2 s y su botón de acceso lleva al enlace oficial con su tipo (`biblioteca.spec.ts`, 0 violaciones de axe). «Evaluar» envía un POST a `/evaluaciones/nueva` con `norma` = slug (acordado con SAR-03)
- Archivos: `src/app/normas/[slug]/`
- Qué hacer: todos los campos de M2, introducción y fuentes, botón «Descargar o consultar norma» (pestaña nueva) con etiqueta Gratuito / De pago / Institucional, botón «Evaluar» hacia la lista (coordinar con Saray).
- Terminado cuando: las 14 fichas abren, ningún dato falta y cargan en menos de 2 s (RNF-04).
- Commits (2): `feat(m2): ficha de norma` · `feat(m3): botón de acceso con tipo de acceso`

### JEA-05 · Mapa de la familia (RF-03)
- [x] Lun 7
- Archivos: `src/app/biblioteca/mapa/`
- Qué hacer: mapa gráfico por grupos y relaciones, generado desde los datos (sin nombres fijos), cada nodo abre su ficha, operable con teclado y con alternativa textual.
- Commits (1): `feat(m1): mapa gráfico navegable de la familia`

### JEA-06 · Administración de contenido (M7, RF-15, extensibilidad)
- [x] Lun 7 · Depende de DOM-03, DOM-04 · **Hecho (Mar 8):** `admin-contenido.spec.ts` crea la familia de prueba ISO/IEC 25010 solo desde la interfaz y comprueba que aparece en biblioteca, mapa, ficha, lista de verificación y tablero (fila con 1 NA y 4 sin responder). 8 pruebas pasan contra Supabase local
- Archivos: `src/app/admin/contenido/`
- Qué hacer: alta, edición y eliminación de familias, normas, apartados e ítems con validación; bloqueo al eliminar algo ya evaluado.
- Terminado cuando: se registra una familia de prueba (por ejemplo ISO/IEC 25010) con una norma y sus ítems **solo desde la interfaz**, y aparece en biblioteca, lista y tablero.
- Commits (3): `feat(admin): familias y normas` · `feat(admin): apartados e ítems` · `test(admin): validaciones y extensibilidad`

### JEA-07 · Contenido: 3-2, 4-1, 5-1-1, 5-1-3
- [x] Lun 7
- Archivos: `content/iso-29110/29110-{3-2,4-1,5-1-1,5-1-3}.json`
- Terminado cuando: formato válido, introducción propia con fuentes, ≥ 5 ítems, enlace verificado y tipo de acceso.
- Commits (4): uno por norma

### JEA-08 · Pruebas E2E de biblioteca y enlaces
- [x] Mar 8 · **Hecho (Dom 13):** con Supabase local y build de producción pasan 342 pruebas de Vitest y 100 de Playwright. `npm run content:links` sobre las 14 partes: 40 enlaces, 33 correctos, 7 para abrir a mano (fuentes secundarias de iso.org y DOI que rechazan robots; solo aviso) y 0 rotos; 0 pendientes. Los 14 enlaces oficiales tienen su fecha de verificación manual
- Archivos: `tests/e2e/biblioteca.spec.ts`, `scripts/verificar-enlaces.ts`
- Qué probar: índice, búsqueda, mapa, ficha, botón de acceso, tiempo de carga de la ficha. El script revisa los 14 enlaces; los que bloqueen robots se abren a mano y se anota el resultado.
- Commits (1): `test(e2e): biblioteca, fichas y verificación de enlaces`

### JEA-09 · Requisitos, trazabilidad y presentación
- [x] Especificación el Dom 6 · resto Mar 8 · **Avance (Mar 8):** especificación (07), matriz de trazabilidad (09) con los 15 RF, 7 RNF y 5 restricciones enlazados a código y casos CP-01 a CP-28, mantenimiento (13), introducción y requisitos del informe, contenido de las diapositivas y guion de la demo en `docs/presentacion/`. **Actualizado (Dom 13):** matriz 1.1 con las 14 partes, el diseño de DOM-09, la migración en la nube y una nueva ejecución de pruebas y enlaces; mantenimiento enlazado a los manuales, el respaldo y la configuración; cliente definido (Danny, acuerdo A6). **Hecho (Lun 14):** verificación del equipo (Doménica y Saray) y validación del cliente (Danny) registradas en la sección «Procedimiento de las secciones 8 y 9» de `07-especificacion-requisitos.md` (v0.4)
- Archivos: `docs/evidencias/{07-especificacion-requisitos,09-matriz-trazabilidad,13-mantenimiento}.md`, `docs/informe/{introduccion,requisitos}.md`, `docs/presentacion/`
- Qué hacer:
  - Especificación de requisitos verificada por el equipo y **validada por el cliente**, con su resultado (IS.2).
  - Matriz requisito → diseño → código → prueba (IS.3).
  - Documento de mantenimiento (IS.6).
  - Introducción y requisitos del informe; plantilla de diapositivas y guion de la demo de 10 minutos.
- Commits (3): `docs: especificación de requisitos` · `docs: trazabilidad y mantenimiento` · `docs: introducción del informe y presentación`

---

## Saray · Evaluaciones y gestión del proyecto

### SAR-01 · Documentos de inicio (GP.1, IS.1)
- [x] Sáb 5 · No depende de código · **Hecho (Sáb 12):** acta de inicio con los datos reales de la reunión del 5 de diciembre (19:00, virtual); Danny es el cliente (CL)
- Archivos: `docs/evidencias/{01-enunciado-trabajo,02-plan-proyecto}.md`, `docs/evidencias/03-actas/2026-12-05-inicio.md`
- Qué hacer: enunciado del trabajo con instrucciones de entrega; plan con tareas (tomar este documento), estimaciones, calendario, recursos, riesgos (plazo corto, 4 integrantes, pausa de Supabase, contenido sin verificar) y control de versiones; acta de arranque donde el equipo revisa el plan.
- Terminado cuando: las 4 personas lo revisaron y el acta refleja la reunión real.
- Commits (2): `docs(gp): enunciado y plan del proyecto` · `docs(gp): acta de inicio`

### SAR-02 · Organizaciones o proyectos (RF-05)
- [x] Dom 6 · Depende de DOM-02, JEA-01
- Archivos: `src/app/organizaciones/`, `src/{services,repositories}/organizaciones.ts`
- Qué hacer: alta, listado, edición y baja con nombre, número de personas y perfil objetivo; aviso si pasa de 25 (ya no es VSE); selector de **organización activa**. Una organización con evaluaciones no se elimina: se muestra un mensaje.
- Terminado cuando: el consultor solo ve; los datos persisten (RNF-02).
- Commits (2): `feat(org): registro y listado` · `feat(org): edición, baja y organización activa`

### SAR-03 · Lista de verificación (M4, RF-06, RF-07, RNF-01, RNF-02)
- [x] Dom 6 · Depende de DOM-02, JEA-02, DAN-01 · Crear, listar y marcar listos (E2E en `tests/e2e/lista-verificacion.spec.ts`) · **Hecho (Lun 7):** cada respuesta recalcula y guarda porcentaje y estado con `calcularNorma` de DAN-01 (usa `calcularCumplimiento`) sobre la lista vigente; el encabezado de la lista los muestra con el formato del tablero
- Archivos: `src/app/evaluaciones/`, `src/{services,repositories}/evaluaciones.ts`
- Qué hacer:
  - Crear evaluación para organización activa + norma.
  - Lista agrupada por proceso, actividad y tarea.
  - Cuatro opciones por ítem que **guardan al hacer clic**; recalcular y guardar porcentaje y estado con `calcularCumplimiento`.
- Terminado cuando: desde la ficha se marca un ítem en **2 clics** (Evaluar → opción) y al recargar sigue marcado.
- Commits (3): `feat(m4): crear evaluación` · `feat(m4): lista por proceso y actividad` · `feat(m4): marcar respuestas y recalcular`

### SAR-04 · Detalle y evidencias (RF-08, RF-12)
- [x] Lun 7 · Depende de SAR-03, DOM-04 · E2E en `tests/e2e/evidencias.spec.ts`
- Archivos: `src/app/evaluaciones/`, `src/{services,repositories}/evidencias.ts`
- Qué hacer: observación, responsable, fecha y acción de mejora; evidencia por enlace (solo `http`/`https`); evidencia por archivo con **URL firmada de subida** (no pasar el archivo por una Server Action); descarga con URL firmada; advertencia de «Cumple» sin evidencia.
- Terminado cuando: se sube, abre y elimina un archivo; un archivo demasiado grande o de tipo no permitido muestra un mensaje.
- Commits (3): `feat(m4): observaciones y acción de mejora` · `feat(m4): evidencias por enlace` · `feat(m4): evidencias por archivo`

### SAR-05 · Historial de evaluaciones (RF-14)
- [x] Lun 7 · Historial por organización, cierre y nueva evaluación desde la anterior listos (E2E en `tests/e2e/evaluacion.spec.ts`) · **Hecho (Lun 7):** al cerrar se recalcula y se guarda el resultado en la misma operación, así la cerrada lo conserva aunque cambie la lista; la siguiente se calcula con la lista vigente · POR VERIFICAR con Doménica: que la migración `evaluaciones_cerradas` esté aplicada en la nube
- Qué hacer: cerrar evaluación (queda de solo lectura), crear una nueva copiando respuestas de la anterior, listar por organización y norma con fecha, porcentaje y evaluador.
- Terminado cuando: hay dos evaluaciones comparables y la cerrada no se puede modificar.
- Commits (2): `feat(historial): cierre de evaluaciones` · `feat(historial): nueva evaluación desde la anterior`

### SAR-06 · Contenido: 5-1-2 completa y 5-1-4
- [x] 5-1-2 Dom 6 (la necesitan las pruebas) · 5-1-4 Lun 7 · **Hecho (Sáb 12):** el sitio ISO Publicly Available Standards cerró y la 5-1-2 de 2011 está retirada (SC-03). La 5-1-2 se redactó con la edición 2025: 72 ítems, uno por tarea (PM.01.01 a SI.06.06 → GP.1.1 a IS.6.6), cotejados con el documento. La 5-1-4 es de pago: 10 ítems por proceso, tomados de la vista previa oficial, con las tareas POR VERIFICAR. Pasan `npm run test` y `npm run content:links` (0 fallos). Enlaces de iso.org verificados a mano el 12 de diciembre
- Archivos: `content/iso-29110/29110-{5-1-2,5-1-4}.json`
- **Al fusionar:** un JSON en `main` no actualiza producción. Avisa a Doménica para que ejecute `npm run content:import` contra la nube (es la única con las claves). Antes de pedir la revisión pasa `npm run test` y `npm run content:links`; ISO rechaza a los robots, así que abre a mano el enlace oficial y anota la fecha en `enlaceVerificadoEl`.
- Qué hacer: la 5-1-2 incluye **todas las tareas** de GP e IS, partiendo de la tabla obligatoria del contexto. Obtener el documento desde ISO Publicly Available Standards, redactar con palabras propias y no subir el PDF. Si Claude Code no tiene el documento delante, no debe listar tareas de memoria.
- Terminado cuando: cada tarea de la norma tiene al menos un ítem con producto esperado y rol, y se cotejó contra el documento.
- Commits (3): `content: 29110-5-1-2 Gestión del Proyecto` · `content: 29110-5-1-2 Implementación de Software` · `content: ficha y lista 29110-5-1-4`

### SAR-07 · Pruebas E2E del flujo de evaluación
- [x] Mar 8 · **Hecho (Lun 7):** con DAN-01 fusionado se agregó la comprobación del porcentaje y el estado (16,67 % y 30 % «En inicio» en DEMO-1)
- Archivos: `tests/e2e/evaluacion.spec.ts`
- Qué probar: crear organización, evaluar, 4 valores, evidencias, 2 clics, persistencia, cierre, bloqueo para consultor, carga < 2 s, accesibilidad.
- Commits (1): `test(e2e): flujo de evaluación`

### SAR-08 · Seguimiento, manual de usuario y ensamblaje
- [x] Actas y reportes cada día · cierre Mar 8 · **Hecho (Sáb 12):** reportes de avance (sin sincronizaciones diarias: desviación registrada) y solicitudes SC-01 a SC-04; manual de usuario con 20 capturas de la app local; `informe-tecnico.pdf` y `manual-usuario.pdf` en `docs/entregables/`
- Archivos: `docs/evidencias/{04-reportes-avance,05-solicitudes-cambio,12-guia-usuario}.md`, `docs/manuales/manual-usuario.md`, `docs/informe/`, `docs/entregables/`
- Qué hacer: reportes de avance con comparación plan vs. real y acciones correctivas (GP.2, GP.3); solicitudes de cambio con estado propuesta → evaluada → aceptada; manual de usuario con capturas (también sirve como guía de usuario, IS.6); unir el informe en APA 7 con una **declaración breve de uso de IA**; armar la carpeta de evidencias en PDF.
- Terminado cuando: entregables 3, 4 y manual de usuario están en `docs/entregables/`.
- Commits (4): `docs(gp): reportes y solicitudes de cambio` · `docs: manual de usuario` · `docs: informe técnico ensamblado` · `docs: carpeta de evidencias`

---

## Danny · Cálculo, tablero, reportes y calidad

### DAN-01 · Motor de cálculo (RF-09, RF-10)
- [x] Sáb 5 (prioridad 1) · No depende de nada · Desbloquea SAR-03 y DAN-02 · **Hecho (Lun 7):** 28 pruebas, cobertura 100 % de `cumplimiento.ts`. Además del contrato: `calcularPorProceso`, `sumarResultados` (organización) y `sinItemsAplicables`. Solo NA con ítems sin responder se toma como «En inicio» (decisión 2): POR VERIFICAR con el equipo
- Archivos: `src/domain/cumplimiento.ts`, `tests/unit/cumplimiento.test.ts`
- Qué hacer: implementar el contrato de la sección 5, más agregación por proceso y por organización. Escribir las pruebas primero.
- Casos mínimos: sin respuestas, todo C, todo NC, todo NA, mezcla con NA, solo P, límites 39/40, 79/80, 99/100, 39,5 y 99,6, total cero.
- Terminado cuando: cobertura 100 % de ese archivo (`npm run test:coverage`).
- Commits (2): `feat(dominio): cálculo de cumplimiento y estados` · `test(dominio): casos límite del cálculo`

### DAN-02 · Tablero de estado (M5, RF-09, RF-11)
- [x] Dom 6 · Depende de DOM-02, DAN-01 · **Hecho (Lun 7):** `/tablero` y `/tablero/[organizacionId]`. El porcentaje se calcula con las respuestas actuales de la última evaluación de cada norma (la organización suma C, P, T y NA, que no se guardan). Con los datos de desarrollo da 50 % «En progreso»; «Gestión de ejemplo» 83,33 % y «Implementación de ejemplo» 0 %, igual que el cálculo a mano (prueba unitaria). Revisión visual con Supabase local hecha el 7 de diciembre (DAN-07 y DAN-08): encontró el desbordamiento de los filtros de brechas, ya corregido, y la captura está en `docs/entregables/tablero-ejemplo.png`
- Archivos: `src/app/tablero/`, `src/{services,repositories}/tablero.ts`
- Qué hacer: indicadores por organización y por norma con porcentaje y estado, avance por proceso, gráficos con Recharts; los gráficos tienen alternativa en tabla y no dependen solo del color. Normas sin evaluación aparecen como «No iniciado».
- Terminado cuando: los números coinciden con un cálculo hecho a mano sobre los datos de desarrollo.
- Commits (3): `feat(m5): resumen por norma y organización` · `feat(m5): avance por proceso` · `feat(m5): gráficos accesibles`

### DAN-03 · Brechas (RF-12)
- [x] Dom 6 · **Hecho (Lun 7):** sección «Brechas pendientes» en `/tablero/[organizacionId]`, con filtros por norma, proceso, respuesta y «solo sin acción» (formulario GET)
- Archivos: `src/domain/brechas.ts`, `src/app/tablero/`
- Qué hacer: lista de ítems NC y P con norma, proceso, responsable y acción de mejora; filtros; señalar las que no tienen acción.
- Commits (1): `feat(m5): brechas pendientes con acción de mejora`

### DAN-04 · Comparación del historial (RF-14)
- [x] Lun 7 · Depende de SAR-05 · **Hecho (Lun 7):** sección «Evolución entre evaluaciones» en `/tablero/[organizacionId]`. Cada evaluación se recalcula con sus respuestas y la lista actual, porque el porcentaje guardado aún no se actualiza (recálculo pendiente de SAR-03). POR VERIFICAR con el equipo: si una evaluación cerrada debe mostrar su porcentaje guardado cuando ya se recalcule
- Qué hacer: gráfico y tabla de la evolución de una norma entre evaluaciones, con la diferencia respecto a la anterior.
- Commits (1): `feat(historial): comparación del avance en el tiempo`

### DAN-05 · Reportes (M6, RF-13)
- [x] Lun 7 · Depende de DAN-02 · **Hecho (Lun 7):** `/reportes/[evaluacionId]/pdf` y `/xlsx`, con enlaces en «Estado por norma» del tablero. Se comprobó con datos de muestra que el PDF muestra tildes, «ñ» y «« »», y que el XLSX no tiene fórmulas (todo el texto va como String). No hizo falta `repositories/reportes.ts`: se reutiliza `obtenerEvaluacion` (SAR). Descarga real con sesión contra Supabase local comprobada el 7 de diciembre: el PDF y el XLSX de `docs/entregables/` salen de ella
- Archivos: `src/app/reportes/`, `src/{services,repositories}/reportes.ts`
- Qué hacer: PDF y XLSX por evaluación con organización, norma, **fecha, responsable**, porcentaje, estado, respuestas, evidencias y brechas. Leer la documentación de `write-excel-file` instalada (usar `write-excel-file/node`). Evitar fórmulas inyectadas en celdas.
- Terminado cuando: ambos archivos abren, muestran tildes correctamente y exigen sesión.
- Commits (2): `feat(m6): reporte en PDF` · `feat(m6): reporte en hoja de cálculo`

### DAN-06 · Contenido: 5-3, 5-4, 5-6-1, 5-6-2
- [x] Dom 6 (dos) · Lun 7 (dos) · **Avance (Lun 7):** los 4 JSON pasan `npm run test` y `npm run content:links` (0 fallos), con fuentes en APA e ítems derivados solo de lo que muestran las vistas previas oficiales (5-3: 11, 5-4: 7, 5-6-1: 6, 5-6-2: 5). Roles vacíos porque las vistas previas no los muestran. **Hecho (Dom 13):** los 4 enlaces de iso.org se abrieron a mano el 13 de diciembre y la fecha está en `enlaceVerificadoEl`. Acceso confirmado en la ficha de ISO: 5-3 de pago (CHF 159); 5-4, 5-6-1 y 5-6-2 gratuitas (CHF 0). La 5-4 figuraba como de pago y se corrigió. `npm run content:links`: 0 pendientes. **Al fusionar:** repetir `npm run content:import` en la nube (Doménica)
- Archivos: `content/iso-29110/29110-{5-3,5-4,5-6-1,5-6-2}.json`
- **Al fusionar:** un JSON en `main` no actualiza producción. Avisa a Doménica para que ejecute `npm run content:import` contra la nube (es la única con las claves). Antes de pedir la revisión pasa `npm run test` y `npm run content:links`; ISO rechaza a los robots, así que abre a mano el enlace oficial y anota la fecha en `enlaceVerificadoEl`.
- Terminado cuando: formato válido, introducción propia con fuentes, ≥ 5 ítems, enlace verificado y tipo de acceso.
- Commits (4): uno por norma

### DAN-07 · Pruebas E2E, rendimiento y accesibilidad
- [x] Mar 8 · **Hecho (Lun 7):** `tablero.spec.ts` y `reportes.spec.ts` con una organización propia de resultados calculados a mano (`datos-tablero.ts`); `calidad.spec.ts` con axe en las 11 rutas en claro y oscuro, ficha y lista < 2 s y recorrido con teclado hasta descargar un reporte. `CI=1 npm run verify` con Supabase local el 2026-12-07: 338 pruebas de Vitest y 100 E2E pasan. La revisión visual encontró que los filtros de brechas desbordaban la tarjeta (corregido)
- Archivos: `tests/e2e/{tablero,reportes,calidad}.spec.ts`
- Qué probar: tablero con datos conocidos, descargas, tiempos < 2 s en ficha y lista (RNF-04), axe en todas las rutas y recorrido con teclado (RNF-07).
- Commits (2): `test(e2e): tablero y reportes` · `test: rendimiento y accesibilidad`

### DAN-08 · Informe de pruebas, portabilidad y cierre
- [x] Casos de prueba Lun 7 · resto Mar 8 · Acta firmada Mié 9 · **Avance (Lun 7):** casos CP-01 a CP-28, informe con resultados reales (Vitest 338, Playwright 100, cobertura de líneas 97,44 %, 4 defectos corregidos), portabilidad aprobada con el README en un clon limpio, y reporte PDF/XLSX de la VSE ficticia generado por el sistema (65,38 %, igual al cálculo a mano). **Avance (Dom 13):** instalación repetida siguiendo solo el manual técnico, en un clon nuevo de `main` y con la base desde cero; registrada en su sección 9. Los pasos 1 a 8 y la sección 4 salen bien; Vitest 342 y E2E 100 con `CI=1`. Sin `CI=1`, como dice hoy la sección 5, fallan 23 E2E por tiempo de espera: D-05, defecto de documentación para DOM-09. **Hecho (Lun 14):** acta de aceptación firmada en la reunión presencial; el cliente acepta el producto sin observaciones (`15-acta-aceptacion.md`, v1.1)
- Archivos: `docs/evidencias/{10-casos-prueba,11-informe-pruebas,15-acta-aceptacion}.md`, `docs/informe/pruebas.md`, `docs/entregables/`
- Qué hacer:
  - Casos y procedimientos de prueba por requisito (IS.5).
  - Informe con resultados **reales** de Vitest y Playwright, defectos y correcciones (IS.4, IS.5).
  - Instalar en el equipo propio siguiendo solo el manual técnico y registrar el resultado (RNF-06).
  - Evaluar una organización de ejemplo y **generar su reporte con el sistema** (entregable 6).
  - Preparar el acta de aceptación para que la firme el cliente (GP.4).
- Commits (5): `docs: casos de prueba` · `docs: informe de pruebas` · `docs: prueba de portabilidad` · `docs: reporte de organización de ejemplo` · `docs: acta de aceptación`

---

## Matriz de cobertura (que nada quede fuera)

| Elemento | Tareas |
|---|---|
| M1 | JEA-03, JEA-05 |
| M2 | JEA-04 + contenido (DOM-07, JEA-07, SAR-06, DAN-06) |
| M3 | JEA-04, JEA-08 |
| M4 | SAR-03, SAR-04 |
| M5 | DAN-02, DAN-03 |
| M6 | DAN-05 |
| M7 | DOM-05, JEA-06 |
| RF-01 | JEA-03 |
| RF-02 | JEA-04, DOM-07, JEA-07, SAR-06, DAN-06 |
| RF-03 | JEA-05 |
| RF-04 | JEA-04 |
| RF-05 | SAR-02 |
| RF-06 | SAR-03 |
| RF-07 | SAR-03 |
| RF-08 | SAR-04, DOM-04 |
| RF-09 | DAN-01, DAN-02 |
| RF-10 | DAN-01 |
| RF-11 | DAN-02 |
| RF-12 | SAR-04, DAN-03 |
| RF-13 | DAN-05 |
| RF-14 | SAR-05, DAN-04 |
| RF-15 | DOM-05, JEA-06 |
| RNF-01 | SAR-03, SAR-07 |
| RNF-02 | DOM-02, SAR-03, SAR-07 |
| RNF-03 | DOM-03, DOM-04, DOM-08 |
| RNF-04 | JEA-04, JEA-08, SAR-07, DAN-07 |
| RNF-05 | DOM-01, DOM-09, definición de terminado |
| RNF-06 | DOM-09, DAN-08 |
| RNF-07 | JEA-01, DAN-07 |
| Extensibilidad sin código | DOM-02, JEA-02, JEA-06 |
| Derechos de autor | JEA-04, JEA-08, contenido |
| Tres capas y pruebas automatizadas | DOM-01, DAN-01 y las E2E de cada persona |
| GP.1 enunciado y plan | SAR-01 |
| GP.2 avances, actas, respaldo | SAR-08, DOM-09 |
| GP.3 correcciones y cambios | SAR-08 |
| GP.4 aceptación | DAN-08 |
| IS.1 revisión del plan | SAR-01 |
| IS.2 requisitos validados | JEA-09 |
| IS.3 diseño y trazabilidad | DOM-09, JEA-09 |
| IS.4 pruebas unitarias | DAN-01, JEA-02, DAN-08 |
| IS.5 integración e informe | DOM-04, DAN-07, DAN-08 |
| IS.6 configuración y guías | DOM-09, SAR-08, JEA-09 |
| Entregable 1 repositorio | Todos |
| Entregable 2 despliegue y usuario | DOM-06 |
| Entregable 3 informe técnico | JEA-09, DOM-09, DAN-08, SAR-08 |
| Entregable 4 evidencias | SAR-01, SAR-08 y quien produce cada documento |
| Entregable 5 manuales | SAR-08, DOM-09 |
| Entregable 6 reporte de ejemplo | DAN-08 |
| Entregable 7 presentación | JEA-09 y todos |

## Exposición (10 minutos)

| Persona | Tramo (2,5 min) |
|---|---|
| Doménica | Arquitectura, seguridad, roles y despliegue |
| Jeancarlo | Biblioteca, fichas, acceso y registro de otra familia |
| Saray | Gestión con el Perfil Básico y demo de la lista de verificación |
| Danny | Cálculo, tablero, brechas, reportes y pruebas |
