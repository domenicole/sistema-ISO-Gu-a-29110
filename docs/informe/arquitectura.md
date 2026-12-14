# Arquitectura y diseño del software

| Campo | Valor |
|---|---|
| Proyecto | ISO-Guía 29110 (Aseguramiento de la Calidad del Software, ESPE) |
| Producto de trabajo | Diseño del software, arquitectónico y detallado (IS.3) |
| Responsable | Doménica (DIS y LT) |
| Estado del código descrito | Rama `main` en el commit `3a43e32`, 13 de diciembre de 2026. El código de la aplicación es el mismo que en `f1f77d6` (8 de diciembre): desde entonces cambiaron el contenido y los documentos |
| Estado del documento | Revisado por la pareja (Jeancarlo) el 13 de diciembre de 2026; correcciones aplicadas, falta su conformidad (`docs/evidencias/08-diseno-software.md`, sección 3) |

> **Uso de IA.** Este borrador lo redactó Claude Code (IA) a partir del código del repositorio y de `docs/CONTEXTO.md`. Cada dato salió de un archivo concreto, que se cita. Lo que no pudo comprobarse lleva la marca `POR VERIFICAR`. Antes de entregarlo debe revisarlo una persona del equipo. La declaración de uso de IA del informe final la redacta el equipo (CONTEXTO, sección 13).

## 1. Propósito y alcance

Este documento describe cómo está construido el sistema: su arquitectura en capas, la responsabilidad de cada módulo, los flujos principales y las decisiones de seguridad. Responde a la actividad IS.3 del Perfil Básico (diseño del software) y es la base de las secciones «Arquitectura» y «Modelo de datos» del informe técnico.

El modelo de datos tiene su propio documento (`modelo-datos.md`) y la justificación de las tecnologías está en `justificacion.md`.

## 2. Visión general

El sistema es una aplicación web de un solo repositorio. Next.js ejecuta en el servidor las páginas, las acciones y las rutas. Supabase aporta la base de datos (PostgreSQL), las cuentas (Auth) y el almacén de archivos (Storage).

![Figura 1. Arquitectura en capas del sistema](figuras/arquitectura-capas.png)

*Figura 1. Arquitectura en capas del sistema. Fuente: elaboración propia a partir de `docs/CONTEXTO.md` (sección 3) y de `eslint.config.mjs`.*

El navegador no accede nunca a las tablas: toda consulta a la base pasa por una capa de datos del servidor, que usa la sesión de la persona. Solo tres operaciones salen de Next.js, todas de evidencias (sección 5.7): la subida de un archivo, que va directo a Storage con una URL firmada; la descarga, en la que el servidor redirige a una URL firmada de Storage; y la apertura de una evidencia de tipo enlace, que redirige a esa dirección.

## 3. Capas y reglas de dependencia

| Capa | Carpetas | Responsabilidad | Puede importar | No puede importar |
|---|---|---|---|---|
| Presentación | `src/app`, `src/components` | Páginas, rutas HTTP, componentes y Server Actions. Pinta lo que devuelve un servicio | Servicios y dominio | `src/repositories`, `src/lib/supabase`, `@supabase/*` |
| Negocio: servicios | `src/services` | Casos de uso: comprueban el rol, validan la entrada y coordinan los repositorios | Dominio y repositorios | `src/app`, `src/components` |
| Negocio: dominio | `src/domain` | Reglas puras y esquemas de validación (Zod). Se prueban sin base de datos | Solo bibliotecas sin framework (Zod) | Next, React, Supabase y las demás capas |
| Datos | `src/repositories`, `src/lib/supabase` | Consultas a Supabase y traducción de sus errores a motivos que entiende el servicio | Clientes de Supabase y tipos de `src/domain` | `src/app`, `src/components`, `src/services` |

Las reglas las hace cumplir ESLint (`eslint.config.mjs`, regla `no-restricted-imports`). Un `import` que viole una de ellas hace fallar `npm run lint` y, con él, el CI. La regla no se desactiva. ESLint no prohíbe que un servicio importe `src/lib/supabase`; hoy ninguno lo hace.

Por qué importa: si una página consultara la base directamente, nada garantizaría que se comprobara el rol ni que se validara la entrada. Al obligar a pasar por un servicio, esos dos pasos quedan en un solo lugar.

## 4. Estructura del repositorio

```
src/app            Rutas y páginas (App Router)
src/components     Componentes por módulo; cada módulo guarda sus Server Actions en acciones.ts
src/services       Casos de uso (auth, contenido, evaluaciones, evidencias, organizaciones, reportes, tablero, usuarios)
src/domain         Reglas puras (biblioteca, brechas, contenido, cumplimiento, evaluaciones, evidencias, formularios-contenido, mapa, organizaciones)
src/repositories   Consultas (contenido, evaluaciones, evidencias, organizaciones, tablero, usuarios)
src/lib/supabase   Clientes de Supabase: server.ts, proxy.ts, admin.ts, env.ts y tipos generados
src/proxy.ts       Filtro de sesión de todo el sitio
content/           Normas y listas de verificación en JSON, más el archivo de la familia (content/iso-29110)
scripts/           Importación de contenido y verificación de enlaces
supabase/          Migraciones, datos de desarrollo (seed.sql) y configuración
tests/             unit, integration, e2e
docs/              Contexto, plan, informe, evidencias y manuales
```

Los cinco archivos `acciones.ts` (Server Actions) están en `src/components/{contenido,evaluaciones,organizaciones,sesion,usuarios}/`. Hay 18 archivos con `"use client"`: solo lo son los componentes que necesitan estado o eventos del navegador.

## 5. Diseño detallado

### 5.1 Rutas y permisos

| Ruta | Contenido | Quién entra | Servicio que usa |
|---|---|---|---|
| `/login` | Acceso | Cualquiera | `auth` |
| `/` | Inicio con accesos según el rol | Cualquier rol | `auth` |
| `/sin-permiso` | Aviso de rol insuficiente | Cualquier rol | — |
| `/biblioteca`, `/biblioteca/mapa` | Índice, buscador y mapa de la familia | Cualquier rol | `contenido` |
| `/normas/[slug]` | Ficha de una norma y botón de acceso al documento | Cualquier rol | `contenido` |
| `/organizaciones`, `/organizaciones/[id]` | Registro de organizaciones y su historial de evaluaciones por norma | Cualquier rol ve. Solo administrador y evaluador crean, editan y borran | `organizaciones`, `evaluaciones`, `contenido` |
| `/evaluaciones/[id]` | Lista de verificación, evidencias, cierre y «nueva evaluación desde esta» | Cualquier rol ve. Solo administrador y evaluador responden, cierran y copian | `evaluaciones`, `evidencias` |
| `/evaluaciones/nueva` (POST) | Abre o reutiliza una evaluación desde la ficha | Administrador y evaluador | `evaluaciones` |
| `/evaluaciones/evidencias/[id]` (GET) | Abre una evidencia: redirige a una URL firmada de un minuto (archivo) o a la dirección guardada (enlace) | Cualquier rol | `evidencias` |
| `/tablero` | Cumplimiento global de cada organización | Cualquier rol | `tablero` |
| `/tablero/[organizacionId]` | Indicadores, gráficos, avance por proceso, evolución entre evaluaciones y brechas pendientes de una organización | Cualquier rol | `tablero` |
| `/reportes/[evaluacionId]/pdf` y `/xlsx` (GET) | Descarga del reporte de una evaluación en PDF o en hoja de cálculo | Cualquier rol | `reportes` |
| `/admin/usuarios` | Cuentas y roles | Administrador | `usuarios` |
| `/admin/contenido` y subrutas | Familias, normas, apartados e ítems | Administrador | `contenido` |

En las rutas del tablero y de los reportes la comprobación de sesión y de rol vive en el servicio: `resumenOrganizaciones` y `tableroDeOrganizacion` llaman a `requireRol()`, y `obtenerReporte` pasa por `obtenerEvaluacion`, que también lo hace.

La matriz de permisos completa está en CONTEXTO, sección 7. El rol se comprueba en el servidor, nunca solo ocultando botones.

### 5.2 Servicios

Los servicios son la API interna del sistema. Los que escriben, y los que leen evaluaciones, evidencias, organizaciones, el tablero, los reportes y las cuentas, comprueban el rol con `requireRol(...)` (directamente o a través de otro servicio) y validan con Zod lo que reciben. La excepción son las lecturas de contenido (`listarFamilias`, `listarNormas`, `listarNormasConApartados`, `obtenerNorma`, `obtenerNormaPorId` y `perfilesSugeridos`, que sale de ellas): confían en el `requireRol` de la página que las llama y en RLS.

| Servicio | Funciones públicas | Rol mínimo |
|---|---|---|
| `auth` | `getUsuarioActual`, `requireRol`, `iniciarSesion`, `cerrarSesion` | Ninguno (es quien lo comprueba) |
| `contenido` | `listarFamilias`, `listarNormas`, `listarNormasConApartados`, `obtenerNorma`, `obtenerNormaPorId`. Altas, cambios y bajas de familias, normas, apartados e ítems | Lectura: cualquier rol (lo imponen la página y RLS). Escritura: administrador |
| `organizaciones` | `listarOrganizaciones`, `obtenerOrganizacion`, `perfilesSugeridos`, `organizacionActiva`, `elegirOrganizacionActiva`. `crearOrganizacion`, `editarOrganizacion`, `eliminarOrganizacion` | Lectura: cualquier rol. Escritura: administrador y evaluador |
| `evaluaciones` | `abrirEvaluacion`, `obtenerEvaluacion`, `historialDeOrganizacion`, `responderItem`, `guardarDetalle`, `cerrarEvaluacion`, `nuevaDesdeAnterior` | Lectura: cualquier rol. Escritura: administrador y evaluador |
| `evidencias` | `agregarEnlace`, `prepararSubida`, `registrarArchivo`, `urlDeEvidencia`, `eliminarEvidencia` | Abrir: cualquier rol. Resto: administrador y evaluador |
| `tablero` | `resumenOrganizaciones`, `tableroDeOrganizacion` | Cualquier rol |
| `reportes` | `obtenerReporte`, `nombreArchivo`, `hojasReporte`, `generarXlsx`. El PDF lo dibuja `src/components/reportes/reporte-pdf.tsx` | Cualquier rol |
| `usuarios` | `listarCuentas`, `crearCuenta`, `cambiarCuenta` | Administrador |

Los servicios que escriben devuelven un resultado que la presentación puede mostrar sin interpretar códigos de error. Muchos devuelven `null` si salió bien, o el mensaje que debe ver la persona. Otros devuelven algo más: los de `contenido`, un `ResultadoEdicion` (el `id` o los mensajes); `nuevaDesdeAnterior`, `{ evaluacionId }` o `{ error }`; `prepararSubida`, una `Subida`; y `abrirEvaluacion`, la evaluación abierta o lo que falta para abrirla.

### 5.3 Dominio

| Módulo | Qué contiene |
|---|---|
| `contenido` | Esquemas Zod de familia, norma, apartado e ítem. Mínimo de 5 ítems por norma, códigos únicos y `slug` válido. Se usa para validar los JSON de `content/` y los formularios |
| `formularios-contenido` | Conversión entre el texto de los formularios de administración y los datos de contenido |
| `biblioteca` | Agrupar normas por tipo, orden de lectura, capítulos vecinos y buscador por palabra clave (Código, Título, Propósito, Introducción e Ítems) |
| `mapa` | Construcción del mapa de la familia a partir de las normas y sus vínculos |
| `evaluaciones` | Valores de respuesta C, P, NC y NA, y agrupación de apartados por proceso. Detecta un «Cumple» sin evidencia. Aviso de evaluación cerrada |
| `cumplimiento` | El cálculo de CONTEXTO, sección 5: porcentaje y estado (`calcularCumplimiento`), por proceso (`calcularPorProceso`), por norma (`calcularNorma`) y por organización (`sumarResultados`), con el caso «Sin ítems aplicables» |
| `brechas` | Ítems NC y P de una evaluación con su acción de mejora (`brechasDeNorma`), y los filtros por norma, proceso, respuesta y «solo sin acción» |
| `evidencias` | Tamaño máximo (5 MB), tipos aceptados, nombre seguro de archivo y ruta |
| `organizaciones` | Límite de 25 personas de una entidad muy pequeña (VSE) |

Todo el cálculo es una función pura que recibe la lista de la norma y los valores respondidos. Por eso se prueba sin base de datos (`tests/unit/cumplimiento.test.ts` y `tests/unit/brechas.test.ts`) y lo comparten la lista de verificación, el tablero y los reportes.

### 5.4 Repositorios y clientes de Supabase

Hay tres clientes, cada uno con un propósito distinto (`src/lib/supabase/`):

| Cliente | Archivo | Credencial | Respeta RLS | Uso |
|---|---|---|---|---|
| De sesión | `server.ts` | Clave publicable y cookies de la persona | Sí | Todos los repositorios. `cache` entrega el mismo cliente durante un renderizado |
| Del proxy | `proxy.ts` | Clave publicable y cookies de la petición | Sí | Refrescar el token y saber si hay sesión |
| De administración | `admin.ts` | Clave secreta | **No** | Crear cuentas (Auth) e importar contenido. Siempre después de comprobar el rol |

`server.ts` y `admin.ts` empiezan con `import "server-only"`: si alguien los importara desde un componente del navegador, la compilación fallaría y la clave secreta no podría filtrarse al cliente. La clave secreta no lleva el prefijo `NEXT_PUBLIC_`.

Los repositorios traducen los errores de Postgres a motivos de negocio. Por ejemplo, el código `42501` (sin permiso por RLS) pasa a `sin_permiso`, `23514` (restricción de integridad) pasa a `item_ajeno` y `55000` (evaluación cerrada) pasa a `cerrada`.

### 5.5 Flujo de una operación: marcar un ítem

![Figura 2. Secuencia de «marcar un ítem»](figuras/flujo-respuesta.png)

*Figura 2. Secuencia de «marcar un ítem de la lista de verificación». Fuente: `src/components/evaluaciones/acciones.ts`, `src/services/evaluaciones.ts` y `src/repositories/evaluaciones.ts`.*

1. La persona pulsa C, P, NC o NA. El navegador envía la acción con su cookie de sesión.
2. El proxy comprueba que haya una sesión válida. Si no la hay, redirige a `/login`.
3. La Server Action `accionResponder` llama al servicio `responderItem`.
4. El servicio exige el rol administrador o evaluador y valida con Zod el identificador de la evaluación, el del ítem y el valor.
5. El repositorio hace un `upsert` en `respuestas` con la sesión de la persona (único por evaluación e ítem). Solo cambia `valor`: la observación, el responsable y las evidencias se conservan.
6. PostgreSQL aplica la política RLS (cuenta activa y rol) y dos disparadores: `item_de_la_norma`, que rechaza un ítem de otra norma (`23514`), y `evaluacion_abierta`, que rechaza el cambio si la evaluación ya está cerrada (`55000`).
7. Si la respuesta se guardó, el servicio recalcula el porcentaje y el estado con la lista vigente de la norma (`calcularNorma`) y los guarda en la evaluación. Así el encabezado de la lista siempre muestra el resultado actual.
8. El resultado vuelve como `null` (guardado) o como el motivo del fallo. La acción llama a `refresh()` y la página se vuelve a pintar.

Un cambio sin permiso no produce un error en Supabase: afecta cero filas. Por eso el repositorio comprueba que se haya guardado exactamente una fila antes de dar el resultado por bueno.

### 5.6 Seguridad en profundidad

Ninguna barrera se considera suficiente por sí sola. Una petición debe pasar las cuatro:

| Barrera | Dónde | Qué impide |
|---|---|---|
| 1. Sesión | `src/proxy.ts` | Cualquier página sin sesión. Solo `/login` es pública |
| 2. Rol en el servidor | `requireRol` en cada página protegida y en los servicios. Las Server Actions no lo llaman: lo hace el servicio | Rol insuficiente (lleva a `/sin-permiso`) y cuenta desactivada (lleva a `/login`) |
| 3. RLS en la base | Políticas de cada tabla y de Storage | Leer o escribir sin el rol que corresponde, aunque alguien llame a la API de Supabase directamente. El rol `anon` no tiene permiso sobre ninguna tabla |
| 4. Disparadores | Funciones del esquema `privado`. El disparador `al_crear_cuenta`, que crea el perfil, usa `public.crear_perfil_usuario` | Dejar datos inconsistentes, incluso con la clave secreta, que se salta RLS. Por ejemplo, modificar una evaluación cerrada o sus respuestas y evidencias (migración `evaluaciones_cerradas`) |

Otras medidas:

- Las contraseñas las guarda Supabase Auth, cifradas, en `auth.users`. La aplicación nunca las ve ni las almacena.
- No hay registro público: las cuentas las crea el administrador (RNF-03).
- Un enlace de evidencia o un enlace oficial debe empezar por `http://` o `https://`. Así no se guardan enlaces del tipo `javascript:`.
- Los archivos de evidencia van a un bucket privado, con límite de 5 MB y una lista cerrada de tipos (PDF, PNG, JPG, WEBP, TXT, CSV, DOCX, XLSX y PPTX). No se admite HTML ni SVG, que podrían ejecutar código al abrirse.
- `.env.local` no se sube al repositorio, que es público. `.env.example` solo trae los nombres de las variables.

### 5.7 Evidencias: subida directa con URL firmada

Las Server Actions de Next.js aceptan como máximo 1 MB. Por eso un archivo de evidencia no pasa por el servidor de la aplicación.

1. El navegador pide `prepararSubida` con el nombre y el tamaño del archivo (no el archivo).
2. El servicio comprueba el rol, el tipo y el tamaño, genera la ruta `<respuestaId>/<uuid>-<nombre seguro>` y pide a Storage una URL firmada de subida.
3. El navegador sube el archivo directo a Storage con esa URL.
4. El navegador llama a `registrarArchivo`. El servicio comprueba que la ruta pertenezca a esa misma respuesta y crea la fila en `evidencias`. Si no puede crearla, borra el archivo ya subido.
5. Para abrir una evidencia, `/evaluaciones/evidencias/[id]` pide una URL firmada de descarga que dura 60 segundos. Nunca queda escrita en la página.

### 5.8 Importación del contenido de las normas

El contenido de cada norma vive en `content/iso-29110/<slug>.json` y se carga con `npm run content:import`.

1. `scripts/contenido.ts` lee y valida todos los JSON con los esquemas de `src/domain/contenido.ts`.
2. Si algún archivo es inválido, no se importa nada y se muestra el archivo y el campo de cada error.
3. `scripts/importador.ts` guarda familias y normas por su código con el cliente de administración. Repetir la importación actualiza en lugar de duplicar. En las normas que vienen del JSON **sobrescribe** lo cambiado desde administración y **borra** los apartados e ítems que no estén en el archivo, salvo los ítems con respuestas, que conserva y avisa.

Importar un JSON fusionado a `main` no actualiza producción por sí solo: lo hace quien tiene las claves de la nube (CONTEXTO, sección 9). Qué contenido hay en la nube en cada fecha se registra en `docs/evidencias/14-configuracion.md`, sección 7.

### 5.9 Extensibilidad

Otras familias de normas (por ejemplo ISO 9001 o ISO/IEC 25010) deben poder registrarse desde administración, sin cambiar código (CONTEXTO, sección 4). El diseño lo permite así:

- `familias` es una tabla: una familia nueva es una fila nueva.
- `tipo` de la norma y `perfil_objetivo` de la organización son texto libre.
- La lista de verificación se arma con los apartados e ítems guardados, no con estructuras escritas en el código.

La prueba `tests/e2e/admin-contenido.spec.ts` (JEA-06) cubre esto de principio a fin: crea una familia de prueba (ISO/IEC 25010) solo desde la interfaz, comprueba que aparece en la biblioteca, el mapa, la ficha y la lista de verificación, que se puede responder y que llega al tablero. Su resultado consta en `docs/evidencias/11-informe-pruebas.md`; este documento no lo repite.

### 5.10 Cierre e historial de evaluaciones

Una evaluación puede cerrarse (RF-14). El servicio `cerrarEvaluacion` calcula el porcentaje y el estado en ese momento y los guarda en la misma operación que marca la evaluación como cerrada. Desde ahí es de solo lectura, también en la base: los disparadores de la migración `evaluaciones_cerradas` rechazan los cambios a la evaluación y las altas, cambios y bajas de sus respuestas y evidencias (error `55000`), incluso con la clave secreta. No impiden borrar la evaluación completa: la aplicación no ofrece borrarla (solo lo hace para deshacer una copia a medias, si `nuevaDesdeAnterior` no logra copiar las respuestas) y las pruebas lo usan para limpiar. La aplicación muestra el aviso «La evaluación está cerrada».

**Limitación:** los disparadores protegen las filas, no los archivos. La política `evidencias_escritura` de Storage solo comprueba el rol, así que un administrador o un evaluador podría borrar o sobrescribir, con la API de Storage, el archivo de una evaluación cerrada. La aplicación no lo hace.

`nuevaDesdeAnterior` crea la evaluación siguiente a partir de una cerrada: copia las respuestas con su responsable, fecha, observación y acción de mejora, para que la persona registre solo lo que cambió. Las evidencias no se copian. Si ya hay una evaluación abierta de esa organización y norma, la lleva a ella en vez de duplicarla. El porcentaje de la nueva se calcula con la lista vigente.

El historial (`historialDeOrganizacion`) agrupa las evaluaciones de una organización por norma, en el orden de la biblioteca, y se muestra en `/organizaciones/[id]`.

### 5.11 Cálculo, tablero y reportes

- **Tablero.** `tableroDeOrganizacion` toma la última evaluación de cada norma, calcula con sus respuestas actuales y suma C, P, T y NA de todas las normas evaluadas para dar el resultado de la organización (CONTEXTO, sección 5, decisión 5). La página muestra el estado por norma, el avance por proceso, la evolución entre evaluaciones (cada una se calcula con sus respuestas, para que sean comparables) y las brechas pendientes con filtros. Las normas sin evaluar aparecen como «No iniciado». Se advierte cuando hay ítems «Cumple» sin evidencia.
- **Evaluación cerrada: valor guardado y recalculado.** La lista de verificación y el historial muestran el porcentaje y el estado guardados al cerrar. El tablero y los reportes los recalculan con la lista vigente, así que, si la lista cambia después del cierre, la misma evaluación puede mostrar valores distintos. El historial que pide RF-14 se guarda; lo que esas dos pantallas no cumplen es el criterio de la especificación de conservar el porcentaje y el estado del cierre. Es una limitación conocida de la versión 1.0.
- **Gráficos.** `src/components/tablero/grafico-cumplimiento.tsx` usa Recharts. Cada gráfico va acompañado de una tabla con los mismos datos, para que se pueda leer sin verlo (RNF-07).
- **Reportes.** `obtenerReporte` reúne organización, norma, fecha, responsable, porcentaje, estado, respuestas, evidencias y brechas, con el porcentaje calculado con las respuestas actuales, igual que el tablero. La ruta `/reportes/[evaluacionId]/pdf` dibuja el PDF con `@react-pdf/renderer`, y `/reportes/[evaluacionId]/xlsx` genera la hoja de cálculo con `write-excel-file`, en tres hojas (resumen, respuestas y brechas). En el XLSX todo el texto va como cadena, para que Excel no interprete como fórmula un valor que una persona escribió empezando por `=`, `+`, `-` o `@`.

## 6. Despliegue e integración continua

![Figura 3. Despliegue e integración continua](figuras/despliegue.png)

*Figura 3. Despliegue e integración continua. Fuente: `.github/workflows/ci.yml`, `.github/workflows/keep-alive.yml` y `vercel.json`.*

| Elemento | Detalle |
|---|---|
| CI «calidad» | En cada pull request y en cada push a `main`: `npm run lint`, `npm run typecheck`, Supabase local desechable, `npm run test:coverage`, `npm run build` y `npm run test:e2e` (Node 24, Ubuntu). Sube el reporte de Playwright como evidencia |
| Despliegue | Vercel, plan Hobby, región `pdx1` (`vercel.json`). Compila y publica al fusionar en `main` |
| Base de datos | Supabase en la nube. Solo Doménica aplica migraciones e importa contenido. Si la nube está al día con las migraciones se comprueba y registra en `14-configuracion.md`, sección 7 |
| Mantener activo | Un workflow diario consulta la función `latido()`, para que Supabase no pause el proyecto por inactividad. Ver `docs/evidencias/14-configuracion.md` |

La configuración detallada y las variables de entorno están en `docs/evidencias/14-configuracion.md` y en el manual técnico.

## 7. Estado de implementación

Comprobado en `main` (commit `3a43e32`, 13 de diciembre de 2026; mismo código que `f1f77d6`) revisando que existan las rutas, los servicios y los módulos de dominio que se citan. Esta tabla dice qué **existe** en el código; el resultado de las pruebas está en `docs/evidencias/11-informe-pruebas.md`.

| Módulo | Estado en `main` |
|---|---|
| M1 Biblioteca y M2 Ficha | Rutas `/biblioteca`, `/biblioteca/mapa` y `/normas/[slug]` presentes |
| M3 Acceso al documento oficial | Se muestra desde la ficha (`/normas/[slug]`) |
| M4 Lista de verificación y evidencias | Rutas `/evaluaciones/[id]` y de evidencias presentes. Cada respuesta recalcula el porcentaje y el estado |
| Organizaciones | Rutas `/organizaciones` y `/organizaciones/[id]` presentes |
| Historial de evaluaciones (RF-14) | Cierre, «nueva evaluación desde la anterior» e historial por organización presentes (sección 5.10) |
| Cálculo del porcentaje y del estado | `src/domain/cumplimiento.ts` presente, con `src/domain/brechas.ts` |
| M5 Tablero y brechas | Rutas `/tablero` y `/tablero/[organizacionId]` presentes |
| M6 Reportes PDF y XLSX | Rutas `/reportes/[evaluacionId]/pdf` y `/xlsx` presentes |
| M7 Administración | `/admin/usuarios` y `/admin/contenido` presentes |
| Contenido de las 14 partes | 14 JSON de normas más `familia.json` en `content/iso-29110/` |

Las bibliotecas de gráficos y reportes (`recharts`, `@react-pdf/renderer`, `write-excel-file`) ya las usa el código: la primera en `src/components/tablero/grafico-cumplimiento.tsx`, y las otras dos en `src/components/reportes/reporte-pdf.tsx`, `src/app/reportes/` y `src/services/reportes.ts`.

## 8. Decisiones de diseño y requisitos que atienden

| Decisión | Requisito |
|---|---|
| Capas con dependencias comprobadas por ESLint | RNF-05 Mantenibilidad |
| Rol comprobado en el servidor y en la base (RLS) | RNF-03 Seguridad, RF-15 |
| Contraseñas en Supabase Auth, sin registro público | RNF-03 Seguridad |
| Evaluaciones guardadas en PostgreSQL | RNF-02 Persistencia |
| «Evaluar» desde la ficha reutiliza o crea la evaluación y lleva a la lista: marcar un ítem cuesta 2 clics | RNF-01 Usabilidad |
| Subida directa de archivos con URL firmada | RF-08 Evidencias |
| Cálculo como funciones puras en `domain/cumplimiento.ts`, compartidas por lista, tablero y reportes | RF-09, RF-10 |
| Gráficos acompañados de su tabla y con el porcentaje escrito en cada barra | RF-11, RNF-07 |
| Brechas (NC y P) con su acción de mejora y filtros | RF-12 |
| Reporte de una evaluación en PDF y en hoja de cálculo, generado en el servidor | RF-13 |
| Evaluación cerrada de solo lectura, impuesta por disparadores en la base | RF-14 Historial, RNF-02 |
| Familias, tipos y perfiles como datos, no como código | Extensibilidad |
| Instalación documentada y CI reproducible | RNF-05, RNF-06 Portabilidad |
| Navegación con teclado, contraste y pruebas axe en cada página | RNF-07 Accesibilidad |

La matriz completa de trazabilidad requisito, diseño, código y prueba la elaboró JEA-09 (`docs/evidencias/09-matriz-trazabilidad.md`).
