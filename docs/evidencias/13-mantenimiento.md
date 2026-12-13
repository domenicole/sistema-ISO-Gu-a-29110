# Documento de mantenimiento · ISO-Guía 29110

| Campo | Valor |
|---|---|
| Producto de trabajo | Documento de mantenimiento (ISO/IEC 29110, Perfil Básico, actividad IS.6) |
| Versión | 1.1 |
| Fecha | 13 de diciembre de 2026 |
| Elaboró | Jeancarlo (AN, análisis) |
| Base | Código de `main` al 8 de diciembre de 2026, [`README.md`](../../README.md) y [`CONTEXTO.md`](../CONTEXTO.md) |

Este documento es para quien mantenga el sistema después de la entrega: cómo está organizado, cómo hacer los cambios más frecuentes sin romper nada y qué revisar si algo falla. La instalación paso a paso está en el [manual técnico](../manuales/manual-tecnico.md) y el uso del sistema, en el [manual de usuario](../manuales/manual-usuario.md).

## 1. Organización del código

| Capa | Carpeta | Contiene | No puede importar |
|---|---|---|---|
| Presentación | `src/app`, `src/components` | Páginas, rutas de descarga y componentes | `src/repositories`, `src/lib/supabase`, `@supabase/*` |
| Negocio | `src/services` | Casos de uso: comprueban el rol y llaman a los repositorios | La presentación |
| Negocio | `src/domain` | Reglas puras: cálculo, brechas, búsqueda, mapa, validación del contenido | Framework, base de datos u otras capas |
| Datos | `src/repositories`, `src/lib/supabase` | Consultas a Supabase | Capas superiores |

ESLint (`eslint.config.mjs`) hace cumplir estas reglas: un import que las rompa hace fallar `npm run lint` y el CI. No se desactiva la regla; si un cambio la necesita, el diseño está mal ubicado.

Otras carpetas:

| Carpeta | Contiene |
|---|---|
| `content/<familia>/` | `familia.json` y un JSON por norma con su ficha y su lista de verificación |
| `scripts/` | Lectura y validación del contenido, importador y verificador de enlaces |
| `supabase/migrations/` | Esquema, políticas RLS, almacenamiento de evidencias y cambios posteriores |
| `supabase/seed.sql` | Datos de desarrollo: cuentas de prueba y la «Norma de ejemplo» |
| `tests/{unit,integration,e2e}/` | Pruebas de Vitest y Playwright |
| `.github/workflows/` | `ci.yml` (pruebas en cada pull request) y `keep-alive.yml` (consulta diaria a la base) |

## 2. Antes de cualquier cambio

1. Actualizar `main` (`git pull`) y crear una rama con el identificador del cambio.
2. Levantar la base local: `npm run db:start` (necesita Docker) y `npm run db:reset` si hay migraciones nuevas.
3. Exportar las variables de la base **local** en la terminal (sección 11 de `CONTEXTO.md`). Sin ellas, las pruebas de integración y casi todas las E2E se omiten en silencio.
4. Hacer el cambio con sus pruebas y ejecutar `npm run verify` (lint, tipos, Vitest, compilación y Playwright).
5. Abrir un pull request; fusionar con «Create a merge commit» cuando el CI esté en verde.

> **Cuidado con `.env.local`.** Si apunta a la base de la nube, `npm run content:import` y cualquier script modifican producción. Para trabajar en local, exporta las variables locales en la terminal o ajusta `.env.local` antes de ejecutar scripts.

## 3. Cambios frecuentes

### 3.1 Corregir o agregar una norma de una familia existente

1. Editar o crear `content/<familia>/<slug>.json` con el formato de la sección 9 de `CONTEXTO.md`: introducción propia con fuentes, al menos 5 ítems, enlace oficial, tipo de acceso y fecha de verificación.
2. `npm run test`: `tests/unit/contenido.test.ts` valida todos los JSON e indica archivo y campo de cada error.
3. `npm run -s content:links > informe-enlaces.md`: revisa el enlace oficial y las fuentes. Los sitios que rechazan programas (iso.org, por ejemplo) se abren a mano en el navegador y la fecha se anota en `enlaceVerificadoEl`.
4. Importar en la base local y comprobar la ficha. Después del merge, la persona con las claves de la nube ejecuta `npm run content:import` para llevarlo a producción.

El importador es idempotente: actualiza por código, no duplica, y **nunca borra ítems que ya tienen respuestas** (los conserva y lo avisa). Un JSON fusionado no cambia producción hasta que se importa.

### 3.2 Registrar otra familia (por ejemplo ISO/IEC 25010)

Sin cambiar código, de dos maneras:

- **Desde la interfaz:** como administrador, en «Administración de contenido» (`/admin/contenido`), crear la familia, sus normas, apartados e ítems. La prueba `tests/e2e/admin-contenido.spec.ts` comprueba este camino de punta a punta.
- **Con archivos:** crear `content/<carpeta-nueva>/familia.json` y los JSON de sus normas, y seguir los pasos de 3.1.

El tipo de norma y el perfil objetivo son texto libre: los grupos de la biblioteca y del mapa salen de esos datos.

### 3.3 Revisar los enlaces de las normas

Los sitios oficiales cambian sus direcciones. Se recomienda ejecutar `npm run -s content:links > informe-enlaces.md` al menos una vez por semestre. El script termina con error si hay enlaces rotos, enlaces oficiales bloqueados sin fecha de verificación manual o normas sin enlace oficial. Nunca se enlazan copias no autorizadas ni se suben PDF de normas al repositorio.

### 3.4 Cambiar la base de datos

1. Crear una migración nueva en `supabase/migrations/` (nunca editar una ya aplicada). Si crea una tabla, en el mismo archivo: `enable row level security`, los `grant` para `authenticated` y `service_role`, y sus políticas (sección 6 de `CONTEXTO.md`).
2. `npm run db:reset` para aplicarla en local y `npm run db:types` para regenerar `src/lib/supabase/database.types.ts`.
3. Agregar pruebas de integración si cambian permisos (`tests/integration/rls.test.ts`).
4. Solo el líder técnico aplica la migración en la nube, después del merge.

Los comportamientos de Supabase que más confunden (cambios que afectan 0 filas sin dar error, «permission denied» por falta de `grant`, códigos `42501` y `23514`) están en la sección 6 de `CONTEXTO.md`, «Al programar contra la base». Los repositorios convierten esos códigos en un resultado (por ejemplo `sin_permiso` o `ultimo_administrador`) y la interfaz muestra un mensaje.

### 3.5 Cuentas y roles

Las cuentas se crean y desactivan desde «Usuarios» (`/admin/usuarios`); no hay registro público. Siempre debe quedar al menos un administrador activo: la base rechaza quitar el rol o desactivar al último.

### 3.6 Actualizar dependencias

- Avisar al equipo antes de agregar o actualizar una dependencia, para evitar conflictos en `package-lock.json`, e instalar con `npm ci`.
- Next.js 16 cambia APIs respecto de versiones anteriores: antes de modificar código de Next, leer la guía incluida en `node_modules/next/dist/docs/` (ver `AGENTS.md`).
- Después de actualizar, ejecutar `npm run verify` completo con la base local.

## 4. Operación del servicio

| Tema | Qué hacer |
|---|---|
| Pausa de Supabase | El plan gratuito pausa el proyecto tras 7 días con poca actividad. `keep-alive.yml` consulta la base a diario (08:23, hora de Ecuador) con los secretos `SUPABASE_URL` y `SUPABASE_PUBLISHABLE_KEY`. Si el flujo falla, revisar los secretos o reactivar el proyecto en el panel de Supabase. GitHub desactiva los flujos programados tras 60 días sin actividad en el repositorio: reactivarlo desde la pestaña Actions |
| Secretos | `.env.local` nunca se sube (el repositorio es público). `SUPABASE_SECRET_KEY` solo se usa en el servidor y en scripts, nunca con el prefijo `NEXT_PUBLIC_` |
| Respaldo | El respaldo del repositorio (`git bundle` guardado fuera de GitHub) se documenta en [`06-respaldo.md`](06-respaldo.md) |
| Versiones | La versión entregada se marca con la etiqueta `v1.0`, con el procedimiento de la sección 4 de [`14-configuracion.md`](14-configuracion.md). Cada versión posterior (`v1.1`, `v1.2`…) se registra como línea base en la sección 5 de ese documento |

## 5. Diagnóstico de problemas comunes

| Síntoma | Causa probable | Solución |
|---|---|---|
| Las pruebas E2E o de integración aparecen como omitidas | Faltan las variables de la base local en la terminal | Exportarlas (sección 11 de `CONTEXTO.md`) y repetir |
| «permission denied for table …» | La migración no tiene `grant` | Agregar los `grant` en una migración nueva |
| La página guarda pero el dato no cambia | La política RLS no permite la operación y se afectaron 0 filas | Revisar la política y el rol de la cuenta |
| `npm run content:import` falla con «Contenido inválido» | Un JSON no cumple el formato | Corregir el archivo y el campo que indica el mensaje |

## 6. Pendientes conocidos en esta versión

Están en la sección 5 de la [matriz de trazabilidad](09-matriz-trazabilidad.md#5-pendientes-al-cerrar-esta-versión), con el requisito al que afectan y su responsable.

## 7. Historial de versiones

| Versión | Fecha | Autor | Cambio |
|---|---|---|---|
| 1.0 | 2026-12-08 | Jeancarlo | Primera versión, con el código de `main` al 8 de diciembre |
| 1.1 | 2026-12-13 | Jeancarlo | Enlaces al manual técnico, al manual de usuario, al respaldo y a la configuración, ya publicados |
