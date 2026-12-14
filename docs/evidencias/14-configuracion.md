# Evidencia 14 · Gestión de la configuración y versiones

| Campo | Valor |
|---|---|
| Proyecto | ISO-Guía 29110 |
| Proceso y actividad | Implementación del software (IS), actividad IS.6: integración y entrega |
| Producto de trabajo | Configuración del software y control de versiones |
| Responsable | Doménica (LT) |
| Estado | Borrador. Las líneas base `v1.0` y el respaldo de la entrega se completan al cierre |
| Versión descrita | Código de `main` en el commit `3a43e32` (13 de diciembre de 2026); la aplicación es la misma que en `f1f77d6` |

> **Uso de IA.** Este borrador lo redactó Claude Code (IA) a partir de `docs/CONTEXTO.md` (sección 10), `package.json`, `.github/workflows/`, `vercel.json` y el historial de Git. Lo que aún no ocurrió (etiqueta `v1.0`, respaldo de la entrega) aparece como `POR COMPLETAR`. Debe revisarlo una persona del equipo antes de entregarlo.

## 1. Elementos de configuración

Estos son los elementos que se controlan con versiones. Todos viven en el repositorio de GitHub (público).

| Elemento | Dónde | Cómo se versiona |
|---|---|---|
| Código de la aplicación | `src/` | Git, ramas por tarea y *pull request* |
| Esquema de la base de datos | `supabase/migrations/` | Una migración nueva por cada cambio, nunca se edita una ya aplicada. El nombre empieza con la fecha y la hora |
| Contenido de las normas | `content/iso-29110/*.json` | Git, un commit por norma |
| Pruebas | `tests/` | Git |
| Dependencias | `package.json` y `package-lock.json` | Git. `npm ci` instala exactamente las versiones bloqueadas |
| Integración continua | `.github/workflows/` | Git |
| Despliegue | `vercel.json` | Git |
| Documentación | `docs/`, `README.md`, `CLAUDE.md`, `AGENTS.md` | Git |
| Habilidades de apoyo (Claude Code) | `.claude/`, `skills-lock.json` | Git. La versión de las habilidades queda fijada en `skills-lock.json` |

**No se versionan** (por seguridad o porque se generan): `.env.local` y demás archivos `.env*` (salvo `.env.example`), `node_modules/`, `.next/`, `graphify-out/`, los reportes de pruebas y los PDF de normas ISO. Los PDF solo se admiten en `docs/entregables/` (`.gitignore`).

## 2. Entornos y su configuración

| Entorno | Base de datos | Aplicación | Variables |
|---|---|---|---|
| Local (cada integrante) | Supabase local en Docker, creada con las migraciones y `supabase/seed.sql` | `npm run dev` en el puerto 3000 | `.env.local` de cada persona, con las claves locales |
| Integración continua | Supabase local desechable, levantada en cada ejecución | `npm run build` y `npm run test:e2e` | El propio workflow las toma de `supabase status` y las pasa al entorno. No usa secretos |
| Producción | Supabase en la nube | Vercel, plan Hobby, región `pdx1`. Compila y publica al fusionar en `main` | Variables del proyecto en Vercel |

Las variables que usa la aplicación son tres. Aquí solo van los nombres:

| Variable | Dónde se lee | Secreta |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Navegador y servidor | No |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Navegador y servidor | No (clave publicable) |
| `SUPABASE_SECRET_KEY` | Solo el servidor (`server-only`) | **Sí**. Ignora las políticas RLS |

El workflow «Mantener Supabase activo» usa además dos secretos de GitHub Actions: `SUPABASE_URL` y `SUPABASE_PUBLISHABLE_KEY`.

Los valores nunca se escriben en el repositorio ni en este documento.

## 3. Estrategia de versiones

Reglas de CONTEXTO, sección 10:

1. Cada integrante usa su propia cuenta y su propio equipo. **Nadie hace commits a nombre de otra persona.** El docente evalúa el aporte individual con el historial.
2. Una rama por tarea, con el ID de la tarea: por ejemplo `feat/DOM-08-e2e-roles`.
3. Commits pequeños, en español, con el ID: por ejemplo `test(e2e): acceso y permisos por rol`.
4. *Pull request* a `main`, con el CI en verde y la revisión de la pareja: Doménica ↔ Jeancarlo y Saray ↔ Danny.
5. Se fusiona con **«Create a merge commit»**. Nunca *squash*, porque borra el historial individual.
6. Cada integrante sincroniza seguido: `git pull` en `main` y fusiona `main` en su rama al empezar una tarea.

Definición de terminado de cada tarea: criterios cumplidos y `npm run verify` en verde, pruebas incluidas, interfaz usable con teclado, comentarios en los módulos principales, `/simplify` antes del commit y la casilla marcada en `docs/PLAN_TAREAS.md`.

El CI «calidad» se ejecuta en cada *pull request* y en cada push a `main`: estilo, tipos, pruebas con cobertura, compilación y E2E, con una base local desechable. Sube el reporte de Playwright como artefacto durante 14 días.

## 4. Versionado del producto

| Dato | Valor |
|---|---|
| Versión en `package.json` | `0.1.0` |
| Etiquetas (*tags*) existentes | Ninguna, al 13 de diciembre de 2026 (`git tag -l` y `git ls-remote --tags origin` no devuelven nada) |
| Etiqueta de entrega prevista | `v1.0` |

La entrega será la etiqueta `v1.0`, sobre `main`, después de la última fusión y del congelamiento de código (el plan lo fijó el martes 8 de diciembre, 18:00). `POR DECIDIR`: si se actualiza también la versión de `package.json` a `1.0.0` para que coincida con la etiqueta.

### Procedimiento para crear la etiqueta

Solo cuando `main` esté en su estado final y el CI esté en verde:

```bash
git switch main
git pull --ff-only
git tag -a v1.0 -m "ISO-Guía 29110, versión de entrega"
git show v1.0 --stat      # comprobar que apunta al commit esperado
git push origin v1.0      # lo hace la persona responsable
```

## 5. Líneas base

Una línea base es una foto de la configuración que se entrega. Se completa al cierre, con datos reales.

| Línea base | Etiqueta | Commit | Fecha | Estado del CI | Responsable |
|---|---|---|---|---|---|
| Entrega al docente | `v1.0` | POR COMPLETAR | POR COMPLETAR | POR COMPLETAR | Doménica |

## 6. Control de cambios

Los cambios al código siguen el flujo de la sección 3. Las solicitudes de cambio del proyecto (propuesta, evaluada y aceptada) las lleva Saray en `docs/evidencias/05-solicitudes-cambio.md`.

Los cambios al esquema de la base solo entran por una migración nueva en un *pull request*, revisada por la pareja. **Solo Doménica aplica migraciones a la base en la nube**, primero con `npx supabase db push --remote --dry-run` para ver qué se aplicaría.

## 7. Auditoría de la configuración

Comprobaciones que se repiten antes de entregar. Marcar solo las que se ejecutaron, con la fecha real.

| Comprobación | Cómo | Resultado |
|---|---|---|
| `main` compila y pasa el CI | Pestaña «Actions» de GitHub, ejecución más reciente en `main` | **Cumple (13 dic 2026).** La ejecución «CI» del push `3a43e32` terminó en `success` (13 dic 2026, 14:53 UTC). Se consultó la API pública de GitHub Actions |
| La producción corresponde a `main` | Despliegue más reciente en Vercel y su commit | **Cumple (13 dic 2026).** El estado «Vercel» del commit `3a43e32` es `success` («Deployment has completed», 13 dic 2026, 14:50 UTC) |
| La base de la nube tiene todas las migraciones | `npx supabase db push --remote --dry-run` no lista migraciones pendientes | **Cumple (11 dic 2026).** Faltaba `20261206183000_evaluaciones_cerradas`; se aplicó y el dry-run respondió «Remote database is up to date» |
| El contenido de la nube coincide con `content/` | `npm run content:import` con la base de la nube, tras comprobar la URL | **Cumple (13 dic 2026).** Se importaron las 14 normas (57 apartados y 190 ítems). Una comparación posterior, de solo lectura, entre la nube y `content/` no encontró diferencias. En la nube había 0 evaluaciones |
| El workflow «Mantener Supabase activo» se ejecuta cada día | Pestaña «Actions», ejecuciones con evento `schedule` | **Se ejecuta (13 dic 2026).** Hay ejecuciones programadas con resultado `success` cada día del 8 al 13 de diciembre de 2026. En esos días el proyecto tuvo además uso normal, así que el periodo no permite atribuir solo a esta consulta que no se pausara |
| El repositorio no contiene secretos ni PDF de normas | Revisión del historial reciente y de `.gitignore` | **Cumple (13 dic 2026).** En el historial de todas las ramas, los únicos PDF son los de `docs/entregables/` y el único archivo `.env*` es `.env.example`. Una búsqueda por patrón de claves de Supabase (`sb_secret_` y JWT) no encontró ninguna |
| Los commits de las 4 personas aparecen con su identidad | `git shortlog -sne origin/main` | **Hecho (11 dic 2026), con una observación.** Aparecen las 4 personas, cada una con su propio correo, y no se encontraron commits con el correo de otra. Tres integrantes figuran además con dos nombres de visualización para un mismo correo. `POR DECIDIR`: si se unifican con un archivo `.mailmap`, que no reescribe el historial |
| Existe la etiqueta `v1.0` y el respaldo | Ver sección 4 y `docs/evidencias/06-respaldo.md` | **Parcial (13 dic 2026).** Hay un respaldo intermedio (`06-respaldo.md`). Faltan la etiqueta y el respaldo de la entrega |
