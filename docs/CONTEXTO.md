# ISO-Guía 29110 · Contexto general

> Léelo completo antes de tocar código. Las tareas están en [`PLAN_TAREAS.md`](PLAN_TAREAS.md).
> La fuente oficial es la guía del docente (está en Moodle). **No se sube al repositorio.**

## 1. El proyecto

| Campo | Valor |
|---|---|
| Asignatura | Aseguramiento de la Calidad del Software, NRC 36844/5 |
| Docente | Ing. Diego Gamboa Mgtr. |
| Entrega | **Miércoles 9 de diciembre de 2026** |
| Congelamiento de código | Martes 8 de diciembre, 18:00 |
| Repositorio | `domenicole/sistema-ISO-Gu-a-29110` (**público**) |

Aplicación web que (a) presenta la familia ISO/IEC 29110 como un libro digital, (b) da acceso al documento oficial de cada parte respetando derechos de autor, (c) permite autoevaluar organizaciones con listas de verificación y (d) muestra el estado de aplicación en un tablero con reportes.

El propio proyecto se gestiona con el **Perfil Básico** de ISO/IEC 29110, y sus productos de trabajo se entregan como evidencia.

### Equipo y roles (propuesta; se puede ajustar en la reunión de arranque)

| Integrante | Rol ISO/IEC 29110 | Área de código |
|---|---|---|
| Doménica | LT (líder técnico), DIS (diseño) | Base de datos, seguridad, usuarios, despliegue |
| Jeancarlo | AN (análisis) | Biblioteca, fichas, acceso a documentos, administración de contenido |
| Saray | GP (gestión del proyecto) | Organizaciones, listas de verificación, evidencias, historial |
| Danny | PR y pruebas | Cálculo, tablero, brechas, reportes, calidad |

Todo el equipo es PR (programación). El rol CL (cliente) se acuerda con el docente.

## 2. Tecnología (decidida)

| Componente | Elección | Justificación para el informe |
|---|---|---|
| Aplicación web | Next.js 16 (App Router) + React 19 + TypeScript | Un solo lenguaje y repositorio para las tres capas |
| Estilos | Tailwind CSS 4 | Rapidez y control del contraste |
| Datos, login, archivos | Supabase (PostgreSQL, Auth, Storage) | Gratuito; contraseñas cifradas; control por filas (RLS) |
| Validación | Zod | Valida el contenido JSON y los formularios |
| Gráficos | Recharts | Integración directa con React |
| Reportes | `@react-pdf/renderer` (PDF), `write-excel-file` (XLSX) | Se generan en el servidor |
| Pruebas | Vitest (unitarias e integración), **Playwright** (E2E), axe (accesibilidad) | Cubre IS.4 e IS.5 |
| Despliegue | Vercel (plan Hobby) | Gratuito e integrado con GitHub |
| CI | GitHub Actions | lint, tipos, pruebas y build en cada PR |

Las dependencias principales **ya están instaladas**. Antes de agregar otra, avisa al equipo para evitar conflictos en `package-lock.json`.

Riesgos de los planes gratuitos:
- Supabase pausa los proyectos con poca actividad durante 7 días (tarea DOM-06).
- Las Server Actions aceptan como máximo 1 MB: las evidencias se suben **directo a Storage con URL firmada**.

## 3. Arquitectura en capas

```
Presentación      src/app, src/components
      │  (solo llama a servicios)
Negocio           src/services  (casos de uso)  +  src/domain  (reglas puras)
      │
Datos             src/repositories  +  src/lib/supabase
      │
Supabase          PostgreSQL + Auth + Storage
```

ESLint hace cumplir estas reglas (`eslint.config.mjs`):
- `app` y `components` no importan `repositories`, `lib/supabase` ni `@supabase/*`.
- `domain` no importa framework, base de datos ni otras capas.
- `services` no importa presentación; `repositories` no importa capas superiores.

### Dueños de carpetas (para trabajar en paralelo sin pisarse)

| Ruta | Dueño |
|---|---|
| `supabase/`, `src/lib/supabase/`, `src/proxy.ts` | Doménica |
| `src/app/{login,sin-permiso}`, `src/app/admin/usuarios`, `src/components/{sesion,usuarios}/` | Doménica |
| `src/services/{auth,usuarios}.ts`, `src/repositories/usuarios.ts` | Doménica |
| `src/app/layout.tsx`, `src/app/page.tsx`, `src/components/ui/` | Jeancarlo |
| `src/app/{biblioteca,normas}`, `src/app/admin/contenido` | Jeancarlo |
| `src/domain/contenido.ts`, `src/{services,repositories}/contenido.ts`, `scripts/` | Jeancarlo |
| `src/app/{organizaciones,evaluaciones}` | Saray |
| `src/{services,repositories}/{organizaciones,evaluaciones,evidencias}.ts` | Saray |
| `src/app/{tablero,reportes}` | Danny |
| `src/domain/{cumplimiento,brechas}.ts`, `src/{services,repositories}/{tablero,reportes}.ts` | Danny |
| `content/iso-29110/<slug>.json` | Según la tabla de la sección 9 |

Componentes propios de un módulo: `src/components/<modulo>/`.

## 4. Requisitos (resumen en palabras del equipo)

### Módulos
M1 a M5 son **indispensables para aprobar**; M6 y M7 completan la nota máxima.

| Módulo | Mínimo exigido |
|---|---|
| M1 Biblioteca | Índice general, navegación por capítulos, buscador por palabra clave, mapa de la familia |
| M2 Ficha | Código, título, edición, propósito, introducción, audiencia, perfiles, contenido principal, normas vinculadas |
| M3 Acceso | Botón «Descargar o consultar norma» con enlace oficial o copia institucional autorizada |
| M4 Lista de verificación | Cumple / Cumple parcialmente / No cumple / No aplica; evidencias, responsables, fechas, observaciones |
| M5 Tablero | Porcentaje, estado, gráficos de avance, brechas pendientes |
| M6 Reportes | Estado de cada norma a PDF o XLSX, con fecha y responsable |
| M7 Administración | Altas, cambios y bajas de normas, apartados e ítems; roles administrador, evaluador, consultor |

### Funcionales

| ID | Requisito | Prioridad |
|---|---|---|
| RF-01 | Listar todas las partes agrupadas: visión general, perfiles, evaluación y certificación, guías | Alta |
| RF-02 | Introducción propia de cada parte, con fuentes consultadas | Alta |
| RF-03 | Mapa gráfico de la familia, navegable hacia cada ficha | Media |
| RF-04 | Botón para descargar o consultar el documento oficial | Alta |
| RF-05 | Registrar organizaciones o proyectos: nombre, tamaño del equipo, perfil objetivo | Alta |
| RF-06 | Lista de verificación por parte, organizada por proceso, actividad y tarea | Alta |
| RF-07 | Marcar cada ítem como C, P, NC o NA | Alta |
| RF-08 | Evidencias (archivo o enlace), observaciones, responsable y fecha | Media |
| RF-09 | Porcentaje por norma, por proceso y por organización | Alta |
| RF-10 | Estado de aplicación según la tabla de rangos | Alta |
| RF-11 | Tablero con indicadores y gráficos | Alta |
| RF-12 | Brechas (NC y P) con su acción de mejora | Media |
| RF-13 | Exportar a PDF u hoja de cálculo (haremos ambas) | Media |
| RF-14 | Historial de evaluaciones para comparar el avance | Media |
| RF-15 | Administrar normas, apartados, ítems y usuarios con control por rol | Media |

### No funcionales

| ID | Atributo | Criterio de aceptación |
|---|---|---|
| RNF-01 | Usabilidad | Marcar un ítem en menos de 3 clics desde la ficha (máximo 2) |
| RNF-02 | Persistencia | Las evaluaciones se conservan al cerrar y reabrir |
| RNF-03 | Seguridad | Usuario y contraseña cifrada; los roles limitan edición y consulta |
| RNF-04 | Rendimiento | Ficha y lista cargan en menos de 2 s |
| RNF-05 | Mantenibilidad | Git, README, instalación documentada, comentarios en módulos principales |
| RNF-06 | Portabilidad | Se instala en otro equipo siguiendo el manual técnico |
| RNF-07 | Accesibilidad | Contraste legible, textos alternativos, navegación con teclado |

### Extensibilidad (obligatoria)
Otras familias (ISO 9001, ISO/IEC 25010) deben poder registrarse **desde administración, sin cambiar código**. Por eso nada en la interfaz ni en la lógica puede estar escrito en duro para «29110».

## 5. Cálculo del porcentaje y del estado

```
Cumplimiento (%) = (C + 0,5 × P) / (T − NA) × 100
```
C = cumple, P = parcial, T = total de ítems de la norma, NA = no aplica. Los ítems sin responder siguen contando en T.

| Cumplimiento | Estado |
|---|---|
| Sin ítems evaluados | No iniciado |
| Hasta 39 % | En inicio |
| 40 % a 79 % | En progreso |
| 80 % a 99 % | Casi conforme |
| 100 % | Conforme |

Decisiones del equipo para lo que la guía no define (ir en el informe y en las pruebas):
1. Se clasifica con el valor **sin redondear**: 39,5 % es «En inicio»; 99,6 % es «Casi conforme».
2. Hay respuestas pero el resultado es 0 %: «En inicio».
3. Todos los ítems son NA (T − NA = 0): 0 %, «No iniciado», con el aviso «Sin ítems aplicables».
4. El estado sigue el porcentaje. Si hay ítems «Cumple» sin evidencia, se muestra una advertencia (la tabla de la guía describe «Conforme» como cumplido con evidencia).
5. Por proceso: la misma fórmula sobre sus ítems. Por organización: se suman C, P, T y NA de la última evaluación de cada norma.

### Contrato (Danny, DAN-01)
```ts
// src/domain/cumplimiento.ts
export type Valor = "C" | "P" | "NC" | "NA";
export type EstadoAplicacion =
  | "No iniciado" | "En inicio" | "En progreso" | "Casi conforme" | "Conforme";
export interface ResultadoCumplimiento {
  porcentaje: number; // 2 decimales
  estado: EstadoAplicacion;
  c: number; p: number; nc: number; na: number; sinResponder: number;
}
export function calcularCumplimiento(totalItems: number, valores: Valor[]): ResultadoCumplimiento;
```

## 6. Modelo de datos (contrato, DOM-02)

Nombres en español y `snake_case`. Todas las tablas tienen `id uuid`.

| Tabla | Columnas principales |
|---|---|
| `familias` | codigo (único), nombre, descripcion |
| `normas` | familia_id, codigo (único), slug (único), titulo, edicion, tipo, proposito, introduccion, audiencia, perfiles `text[]`, contenido_principal `text[]`, normas_vinculadas `text[]`, fuentes `jsonb`, enlace_oficial, tipo_acceso (`gratuito`/`pago`/`institucional`), enlace_verificado_el, orden |
| `apartados` | norma_id, codigo, nombre, proceso, actividad, orden |
| `items` | apartado_id, codigo, enunciado, producto_esperado, rol_responsable, orden |
| `usuarios` | id = `auth.users.id`, nombre, correo, rol (`administrador`/`evaluador`/`consultor`), activo |
| `organizaciones` | nombre, num_personas, perfil_objetivo, creado_por, creado_en |
| `evaluaciones` | organizacion_id, norma_id, evaluador_id, fecha, porcentaje, estado, cerrada, creado_en |
| `respuestas` | evaluacion_id, item_id, valor (`C`/`P`/`NC`/`NA`), observacion, responsable, fecha, accion_mejora; único (evaluacion_id, item_id) |
| `evidencias` | respuesta_id, tipo (`archivo`/`enlace`), ruta, descripcion, creado_en |

- `tipo` y `perfil_objetivo` son texto libre (extensibilidad). Para 29110, `tipo` usa: `Visión general`, `Perfiles`, `Evaluación y certificación`, `Guías`.
- La contraseña cifrada la guarda Supabase Auth en `auth.users`; `usuarios` es el perfil. Justificarlo en el diagrama E-R.
- Añadidos sobre el modelo de la guía: `proceso`, `actividad`, `orden`, `accion_mejora`, `cerrada`.
- No se elimina una norma o ítem que ya tenga evaluaciones: se muestra un mensaje.
- Una evaluación cerrada conserva su porcentaje y estado aunque luego cambie la lista.

**Solo Doménica aplica migraciones a la base en la nube.** Si necesitas un cambio, crea la migración en un PR y pide revisión.

### Acceso a la base (nube y local configurados igual)

| Ajuste de Supabase | Estado | Consecuencia para las migraciones |
|---|---|---|
| Data API | Activada | La necesita `supabase-js` |
| Exposición automática de tablas nuevas | **Desactivada** (`auto_expose_new_tables = false`) | Cada tabla o función necesita sus `grant` |
| RLS automático en tablas nuevas | Activado en la nube | Cada migración lo activa también de forma explícita, porque en local no es automático |

Toda migración que crea una tabla incluye, en el mismo archivo:
```sql
alter table public.<tabla> enable row level security;
grant select, insert, update, delete on public.<tabla> to authenticated, service_role;
-- nada para anon
create policy ... ;
```
Sin `grant`, la API responde «permission denied»; sin política, las consultas de un usuario devuelven vacío.

Desde DOM-04 las políticas siguen la matriz de la sección 7 y exigen una cuenta **activa**. Una tabla nueva usa `privado.rol_activo()` (el rol, o `null`) y `privado.puede_evaluar()`:
```sql
create policy lectura on public.<tabla> for select to authenticated
  using ((select privado.rol_activo()) is not null);
create policy escritura on public.<tabla> for all to authenticated
  using ((select privado.puede_evaluar()))   -- o: (select privado.rol_activo()) = 'administrador'
  with check ((select privado.puede_evaluar()));
```

Al programar contra la base:
- Un cambio o borrado sin permiso **no da error**: afecta 0 filas. Comprueba lo devuelto (`.select()`) antes de decir «guardado».
- Una inserción sin permiso falla con el código `42501`.
- Una respuesta con un ítem de otra norma se rechaza con el código `23514`.
- Una evaluación o un apartado ya creados no cambian de norma, y un ítem no cambia de apartado (también `23514`): se borran y se crean de nuevo.
- Siempre queda al menos un administrador activo: quitarle el rol o desactivar al último falla con `23514`.
- Archivos de evidencia: bucket privado `evidencias`, máximo 5 MB; PDF, PNG, JPG, WEBP, TXT, CSV, DOCX, XLSX y PPTX. Se sube con `createSignedUploadUrl` y se descarga con `createSignedUrl`, con el cliente de la sesión.

## 7. Roles y permisos

| Acción | administrador | evaluador | consultor |
|---|:-:|:-:|:-:|
| Ver biblioteca, fichas, tablero, reportes | Sí | Sí | Sí |
| Crear organizaciones y evaluar, adjuntar evidencias | Sí | Sí | No |
| Administrar normas, apartados, ítems | Sí | No | No |
| Administrar usuarios | Sí | No | No |

Todas las rutas exigen sesión excepto `/login`. No hay registro público: las cuentas las crea el administrador. Los permisos se validan **en el servidor y con RLS**, no solo ocultando botones.

## 8. Rutas y contratos entre integrantes

| Ruta | Contenido | Dueño |
|---|---|---|
| `/login` | Acceso | Doménica |
| `/admin/usuarios` | Usuarios y roles | Doménica |
| `/biblioteca`, `/biblioteca/mapa` | Índice, buscador, mapa | Jeancarlo |
| `/normas/[slug]` | Ficha y botón de acceso | Jeancarlo |
| `/admin/contenido` | Familias, normas, apartados, ítems | Jeancarlo |
| `/organizaciones` | Registro | Saray |
| `/evaluaciones/[id]` | Lista de verificación | Saray |
| `/tablero`, `/tablero/[organizacionId]` | Indicadores, brechas, historial | Danny |
| `/reportes/[evaluacionId]/{pdf,xlsx}` | Descargas | Danny |

```ts
// src/services/auth.ts (Doménica, DOM-03)
export type Rol = "administrador" | "evaluador" | "consultor";
export interface UsuarioSesion { id: string; nombre: string; correo: string; rol: Rol }
export function getUsuarioActual(): Promise<UsuarioSesion | null>;
export function requireRol(...roles: Rol[]): Promise<UsuarioSesion>; // sin roles: cualquiera con sesión
// Redirige a /login (sin sesión o cuenta desactivada) o a /sin-permiso (rol no permitido).
// Llámalo en CADA página y Server Action protegida; src/proxy.ts solo comprueba que haya sesión.
// Cierre de sesión: <BotonSalir /> de src/components/sesion/boton-salir.tsx

// src/services/contenido.ts (Jeancarlo, JEA-02)
export function listarFamilias(): Promise<Familia[]>;
export function listarNormas(familiaId?: string): Promise<Norma[]>;
export function obtenerNorma(slug: string): Promise<NormaConApartados | null>; // apartados e ítems ordenados
```

Si el contrato que necesitas aún no está en `main`, escribe tu parte contra estas firmas y conéctala cuando se fusione. Cambiar una firma requiere avisar a quienes la usan.

## 9. Contenido de las normas

### Formato: `content/iso-29110/<slug>.json`
```json
{
  "codigo": "ISO/IEC 29110-5-1-2",
  "slug": "29110-5-1-2",
  "titulo": "Guía del Perfil Básico",
  "edicion": "2011",
  "tipo": "Guías",
  "proposito": "…",
  "introduccion": "Redacción propia, mínimo dos párrafos.",
  "audiencia": "…",
  "perfiles": ["Básico"],
  "contenidoPrincipal": ["…"],
  "normasVinculadas": ["29110-4-1"],
  "fuentes": [{ "cita": "Referencia en APA 7", "url": "https://…" }],
  "enlaceOficial": "https://…",
  "tipoAcceso": "gratuito",
  "enlaceVerificadoEl": "2026-12-06",
  "orden": 8,
  "apartados": [
    {
      "codigo": "GP.1", "nombre": "Planificación del proyecto",
      "proceso": "Gestión del Proyecto", "actividad": "GP.1", "orden": 1,
      "items": [
        { "codigo": "GP.1.1", "enunciado": "…", "productoEsperado": "…", "rolResponsable": "GP, LT, CL", "orden": 1 }
      ]
    }
  ]
}
```
La familia va en `content/iso-29110/familia.json`: `{ "codigo", "nombre", "descripcion" }` (Jeancarlo).

### Reglas de contenido
- **Paráfrasis propia con fuente citada.** Copiar texto de ISO anula el criterio.
- Mínimo **5 ítems por norma**; la 5-1-2 lleva **todas las tareas** de la norma.
- Guías de gestión e ingeniería: ítems derivados de las tareas de cada actividad. Visión general, vocabulario y certificación: ítems que verifican que la organización conoce y prepara lo que la parte establece.
- Consulta fuentes oficiales (catálogo ISO, vista previa, ISO Publicly Available Standards). Si no puedes comprobar un dato, **no lo inventes**: márcalo `POR VERIFICAR` y avisa. Esto aplica especialmente al texto generado con IA.
- Verifica cada enlace abriéndolo y anota la fecha. «Verificar» en la tabla = confirmar si sigue gratuito.
- **Nunca subir PDF de normas** ni enlazar copias no autorizadas.
- Un JSON fusionado a `main` **no actualiza producción**: quien tiene las claves de la nube (Doménica) ejecuta `npm run content:import`. Es idempotente y no borra ítems con respuestas.

### Las 14 partes y su dueño

| Slug | Título resumido | Edición | Tipo | Acceso según la guía | Dueño |
|---|---|---|---|---|---|
| 29110-1-1 | Visión general | 2024 | Visión general | Gratuito | Doménica |
| 29110-1-2 | Vocabulario | 2024 | Visión general | Catálogo ISO | Doménica |
| 29110-2-1 | Marco y taxonomía de perfiles | 2015 | Perfiles | Catálogo ISO | Doménica |
| 29110-3-1 | Guía de evaluación | 2020 | Evaluación y certificación | Verificar | Doménica |
| 29110-3-2 | Certificación de conformidad | 2018 + Amd 1:2025 | Evaluación y certificación | Catálogo ISO | Jeancarlo |
| 29110-4-1 | Especificaciones de perfiles de software | 2018 | Perfiles | Catálogo ISO | Jeancarlo |
| 29110-5-1-1 | Guía del Perfil de Entrada | 2012 | Guías | Verificar | Jeancarlo |
| 29110-5-1-2 | Guía del Perfil Básico | 2011 | Guías | Verificar | Saray |
| 29110-5-1-3 | Guía del Perfil Intermedio | 2017 | Guías | Verificar | Jeancarlo |
| 29110-5-1-4 | Guía del Perfil Avanzado | 2018 | Guías | Verificar | Saray |
| 29110-5-3 | Guía de prestación de servicios | 2018 | Guías | Verificar | Danny |
| 29110-5-4 | Guía de desarrollo ágil | 2025 | Guías | Catálogo ISO | Danny |
| 29110-5-6-1 | Ingeniería de sistemas, Entrada | 2015 | Guías | Verificar | Danny |
| 29110-5-6-2 | Ingeniería de sistemas, Básico | 2014 | Guías | Verificar | Danny |

Enlaces que la guía ya da: [1-1](https://www.iso.org/standard/85337.html), [3-2](https://www.iso.org/standard/62732.html), [5-4](https://www.iso.org/standard/82668.html).

### Punto de partida obligatorio de la 5-1-2 (Saray)

| Actividad | Verificar | Evidencia | Rol |
|---|---|---|---|
| GP.1 | Enunciado del trabajo revisado e instrucciones de entrega definidas con el cliente | Enunciado revisado; plan | GP, LT, CL |
| GP.1 | Plan con tareas, estimaciones, calendario, recursos, riesgos y control de versiones | Plan aprobado | GP |
| GP.2 | Reportes de avance y actas con cliente y equipo | Reportes; actas | GP, ET |
| GP.2 | Respaldo periódico del repositorio | Respaldo | GP, LT |
| GP.3 | Avance real comparado con el plan y acciones correctivas | Acciones correctivas | GP |
| GP.3 | Solicitudes de cambio evaluadas y con estado | Solicitudes de cambio | GP, CL |
| GP.4 | Acta de aceptación firmada por el cliente | Acta | GP, CL |
| IS.1 | Equipo revisa el plan al iniciar la implementación | Acta de reunión | LT, ET |
| IS.2 | Especificación de requisitos verificada y validada | Especificación; validación | AN, CL |
| IS.3 | Diseño arquitectónico y detallado trazable a requisitos | Diseño; matriz de trazabilidad | DIS, LT |
| IS.4 | Componentes construidos con pruebas unitarias | Componentes; resultados | PR |
| IS.5 | Pruebas de integración ejecutadas y documentadas | Casos; informe | PR, ET |
| IS.6 | Configuración de software entregada con guía de usuario y mantenimiento | Configuración; guías | LT, GP |

Roles: GP gestor, LT líder técnico, CL cliente, AN analista, DIS diseñador, PR programador, ET equipo.

## 10. Flujo de trabajo con Git

1. Cada integrante usa **su propia cuenta y su propio equipo**. Antes del primer commit:
   ```bash
   git config user.name "Tu Nombre"
   git config user.email "correo-verificado-en-tu-GitHub"
   ```
2. Nadie hace commits a nombre de otra persona. El docente evalúa el aporte individual con el historial.
3. Una rama por tarea: `feat/SAR-03-lista-verificacion`.
4. Commits pequeños, en español, con el ID: `feat(m4): marcar respuestas por ítem (SAR-03)`.
5. Pull request a `main`, con CI en verde y revisión de la pareja: Doménica ↔ Jeancarlo, Saray ↔ Danny.
6. Fusionar con **«Create a merge commit»**. Nunca *squash*: borra el historial individual.
7. Sincronizar seguido: `git pull` en `main` y fusionar `main` en tu rama al empezar cada tarea.

Definición de terminado (aplica a **todas** las tareas):
- Criterios de la tarea cumplidos y `npm run verify` en verde.
- Pruebas incluidas (Vitest para reglas, Playwright para flujos).
- Interfaz usable con teclado, con etiquetas y buen contraste.
- Comentarios en los módulos principales.
- `/simplify` ejecutado sobre los cambios **antes de hacer commit**, y `npm run graph`.
- Casilla marcada en `PLAN_TAREAS.md`.

## 11. Pruebas

| Nivel | Herramienta | Carpeta | Qué cubre |
|---|---|---|---|
| Unitarias | Vitest | `tests/unit/` | Cálculo, estados, brechas, validación de contenido, permisos |
| Integración | Vitest + Supabase local | `tests/integration/` | Repositorios y políticas RLS |
| E2E | Playwright | `tests/e2e/` | Flujos por módulo y por rol, clics (RNF-01), tiempos (RNF-04) |
| Accesibilidad | axe en Playwright | `tests/e2e/` | RNF-07 en cada página |

- `npx playwright test --ui` para depurar; `npx playwright show-report` para la evidencia.
- Contra producción: `PLAYWRIGHT_BASE_URL=https://… npm run test:e2e`.
- Los resultados se copian al informe **tal como salen**. No se reportan pruebas que no se ejecutaron.
- El CI levanta Supabase local en cada PR y corre las pruebas de integración y E2E con los datos de `supabase/seed.sql`.
- Sin Supabase local esas pruebas se **omiten**. Para ejecutarlas en tu equipo (Git Bash), después de `npm run db:reset` si hay migraciones nuevas:
  ```bash
  npm run db:start
  eval "$(npx supabase status -o env | grep -E '^(API_URL|PUBLISHABLE_KEY|SECRET_KEY)=')"
  export NEXT_PUBLIC_SUPABASE_URL=$API_URL NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=$PUBLISHABLE_KEY SUPABASE_SECRET_KEY=$SECRET_KEY
  npm run verify
  ```

## 12. Entregables y rúbrica

| N.º | Entregable | Responsable de cierre |
|---|---|---|
| 1 | Repositorio con commits de las 4 personas | Todos |
| 2 | Sistema desplegado con usuario de prueba para el docente | Doménica |
| 3 | Informe técnico PDF (APA 7): introducción, requisitos, arquitectura, modelo de datos, justificación, pruebas | Saray ensambla |
| 4 | Carpeta de evidencias del Perfil Básico | Saray ensambla |
| 5 | Manual de usuario y manual técnico (PDF) | Saray y Doménica |
| 6 | Reporte de una organización de ejemplo generado por el sistema | Danny |
| 7 | Presentación y demostración de 10 minutos | Todos (2,5 min cada persona) |

| Criterio | Peso |
|---|---|
| Biblioteca y fichas (M1, M2) | 20 % |
| Listas de verificación (M4) | 20 % |
| Estado y tablero (M5) | 15 % |
| Acceso a documentos (M3) | 10 % |
| Reportes y administración (M6, M7) | 10 % |
| Calidad técnica (capas, pruebas, repositorio, README) | 10 % |
| Evidencias ISO/IEC 29110 | 10 % |
| Presentación | 5 % |

La entrega final de PDF va en `docs/entregables/` (única carpeta donde se versionan PDF).
**La contraseña del usuario del docente no se escribe en el repositorio**; se envía por Moodle.

## 13. Integridad académica

- APA 7: Times New Roman 12, interlineado 1,5, sangría 1,27 cm.
- Toda información sobre las normas cita su fuente.
- **El uso de IA debe declararse** en el informe, indicando en qué partes. El equipo redacta un resumen breve por su cuenta.
- Cada integrante demuestra su aporte con commits y en la exposición: hay que **entender** lo que se sube.
- Actas, reportes y firmas reflejan reuniones y hechos reales, con su fecha real.
- El repositorio es público: sin secretos, cédulas, teléfonos ni correos personales en archivos.

## 14. Por confirmar con el docente

1. La guía indica grupos de **3** estudiantes; el equipo es de **4**.
2. La fecha de entrega en Moodle (el equipo trabaja con el 9 de diciembre).
3. Quién actúa como cliente (CL) y firma el acta de aceptación.
4. Las decisiones 2, 3 y 4 de la sección 5.
