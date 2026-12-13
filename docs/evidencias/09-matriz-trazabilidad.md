# Matriz de trazabilidad · ISO-Guía 29110

| Campo | Valor |
|---|---|
| Producto de trabajo | Matriz de trazabilidad (ISO/IEC 29110, Perfil Básico, actividad IS.3) |
| Versión | 1.1 |
| Fecha | 13 de diciembre de 2026 |
| Elaboró | Jeancarlo (AN, análisis) |
| Base | [`07-especificacion-requisitos.md`](07-especificacion-requisitos.md), [`10-casos-prueba.md`](10-casos-prueba.md) y el código de `main` al 13 de diciembre de 2026 |

Cada fila sigue un requisito desde la especificación hasta el diseño, el código que lo implementa y las pruebas que lo comprueban. Sirve en los dos sentidos: para saber qué probar si cambia un requisito y qué requisito se afecta si cambia un archivo.

## Cómo leer la matriz

- **Diseño:** la ruta de la aplicación, las tablas de la base y la capa de negocio que intervienen. La arquitectura en capas está en la sección 3 de [`CONTEXTO.md`](../CONTEXTO.md) y el modelo de datos en su sección 6. El diseño detallado está en [`08-diseno-software.md`](08-diseno-software.md), que remite a [`arquitectura.md`](../informe/arquitectura.md) y [`modelo-datos.md`](../informe/modelo-datos.md) (DOM-09; borradores pendientes de la revisión de la pareja, sección 3 de la evidencia 08).
- **Código:** rutas relativas a `src/` salvo que se indique otra carpeta. Las llaves agrupan archivos: `services/{a,b}.ts` son `services/a.ts` y `services/b.ts`.
- **Prueba:** el caso de [`10-casos-prueba.md`](10-casos-prueba.md) y el archivo que lo ejecuta, en `tests/unit/` (unitaria), `tests/integration/` (integración) o `tests/e2e/` (E2E).
- **Estado:** resultado de la ejecución del 13 de diciembre de 2026 con `main` al día (las 14 partes en `content/`): 342 pruebas de Vitest y 100 de Playwright aprobadas contra Supabase local y la compilación de producción, 0 fallidas. Es posterior a la del [informe de pruebas](11-informe-pruebas.md) (7 de diciembre, 338 de Vitest): las 4 de diferencia llegaron con el recálculo de SAR-03 y SAR-05.

## 1. Requisitos funcionales

| Req. | Diseño | Código | Prueba | Estado |
|---|---|---|---|---|
| RF-01 Índice, capítulos y buscador | `/biblioteca` · tablas `familias`, `normas`, `apartados`, `items` · búsqueda en el dominio | `app/biblioteca/page.tsx`, `components/biblioteca/{indice-familia,buscador,resultados-busqueda,tarjeta-norma}.tsx`, `components/normas/navegacion-capitulos.tsx`, `domain/biblioteca.ts`, `services/contenido.ts`, `repositories/contenido.ts` | CP-01, CP-02 · E2E `biblioteca.spec.ts` · unitaria `biblioteca.test.ts` | Cumple. Comprobado con las 14 partes en sus 4 grupos |
| RF-02 Ficha con introducción y fuentes | `/normas/[slug]` · esquema Zod del contenido · importador idempotente | `app/normas/[slug]/page.tsx`, `domain/contenido.ts`, `scripts/{contenido,importador,importar-contenido}.ts`, `content/iso-29110/*.json` | CP-03, CP-04 · unitaria `contenido.test.ts` · integración `importador.test.ts` · E2E `normas.spec.ts`, `biblioteca.spec.ts` | Cumple con las 14 partes |
| RF-03 Mapa de la familia | `/biblioteca/mapa` · mapa calculado desde los datos | `app/biblioteca/mapa/page.tsx`, `components/biblioteca/mapa-familia.tsx`, `domain/mapa.ts` | CP-05 · E2E `mapa.spec.ts` · unitaria `mapa.test.ts` | Cumple |
| RF-04 Acceso al documento oficial | Columnas `enlace_oficial`, `tipo_acceso`, `enlace_verificado_el` · revisión de enlaces fuera de la aplicación | `components/normas/acceso-norma.tsx`, `components/ui/enlace-externo.tsx`, `scripts/{enlaces,verificar-enlaces}.ts` | CP-06 · E2E `normas.spec.ts`, `biblioteca.spec.ts` · unitaria `enlaces.test.ts` | Cumple. `content:links` del 13 de diciembre: 0 enlaces rotos y 0 pendientes; los 14 enlaces oficiales tienen su fecha de verificación manual |
| RF-05 Organizaciones | `/organizaciones`, `/organizaciones/[id]` · tabla `organizaciones` · organización activa en una cookie | `app/organizaciones/`, `components/organizaciones/`, `domain/organizaciones.ts`, `services/organizaciones.ts`, `repositories/organizaciones.ts` | CP-07 · E2E `evaluacion.spec.ts` · unitaria `organizaciones.test.ts` | Cumple |
| RF-06 Lista por proceso, actividad y tarea | `/evaluaciones/nueva` (POST desde la ficha), `/evaluaciones/[id]` · tablas `evaluaciones`, `apartados` (`proceso`, `actividad`) | `app/evaluaciones/{nueva/route.ts,[id]/page.tsx}`, `components/normas/boton-evaluar.tsx`, `components/evaluaciones/lista-verificacion.tsx`, `domain/evaluaciones.ts`, `services/evaluaciones.ts`, `repositories/evaluaciones.ts` | CP-08 · E2E `lista-verificacion.spec.ts` · unitarias `lista-verificacion.test.ts`, `ruta-evaluar.test.ts` | Cumple |
| RF-07 Valores C, P, NC y NA | Tabla `respuestas`, única por evaluación e ítem | `components/evaluaciones/{opciones-respuesta.tsx,acciones.ts}`, `services/evaluaciones.ts` | CP-09 · E2E `evaluacion.spec.ts`, `lista-verificacion.spec.ts` · unitaria `evaluaciones.test.ts` | Cumple |
| RF-08 Evidencias y datos del ítem | Tabla `evidencias` · bucket privado `evidencias` (5 MB, tipos permitidos) con URL firmada | `components/evaluaciones/{detalle-respuesta,evidencias-respuesta}.tsx`, `app/evaluaciones/evidencias/[id]/route.ts`, `domain/evidencias.ts`, `services/evidencias.ts`, `repositories/evidencias.ts`, `supabase/migrations/20261205232037_bucket_evidencias.sql` | CP-10 · E2E `evidencias.spec.ts`, `evaluacion.spec.ts` · integración `evidencias.test.ts` · unitarias `evidencias.test.ts`, `reglas-evidencias.test.ts` | Cumple |
| RF-09 Porcentaje por norma, proceso y organización | Cálculo en el dominio, sin acceso a datos · columnas `porcentaje`, `estado` de `evaluaciones` | `domain/cumplimiento.ts`, `services/{evaluaciones,tablero}.ts`, `repositories/tablero.ts` | CP-11, CP-12 · unitarias `cumplimiento.test.ts`, `tablero.test.ts`, `evaluaciones.test.ts` · E2E `tablero.spec.ts`, `evaluacion.spec.ts` | Cumple |
| RF-10 Estado según rangos | Tabla de rangos en el dominio | `domain/cumplimiento.ts`, `components/tablero/estado.tsx` | CP-13 · unitaria `cumplimiento.test.ts` · E2E `tablero.spec.ts`, `evaluacion.spec.ts` | Cumple. Decisiones 2 a 4 del cálculo **POR VERIFICAR** con el docente |
| RF-11 Tablero con indicadores y gráficos | `/tablero`, `/tablero/[organizacionId]` | `app/tablero/`, `components/tablero/{grafico-cumplimiento,estado}.tsx`, `services/tablero.ts`, `repositories/tablero.ts` | CP-14 · E2E `tablero.spec.ts` · unitaria `tablero.test.ts` | Cumple |
| RF-12 Brechas con acción de mejora | Columna `accion_mejora` de `respuestas` · filtro por formulario GET | `domain/brechas.ts`, `components/tablero/brechas-pendientes.tsx`, `components/evaluaciones/detalle-respuesta.tsx` | CP-15 · E2E `tablero.spec.ts`, `evidencias.spec.ts` · unitaria `brechas.test.ts` | Cumple |
| RF-13 Reportes PDF y XLSX | `/reportes/[evaluacionId]/{pdf,xlsx}` · generados en el servidor | `app/reportes/[evaluacionId]/{pdf,xlsx}/route.ts`, `components/reportes/reporte-pdf.tsx`, `services/reportes.ts` | CP-16 · E2E `reportes.spec.ts` · unitaria `reportes.test.ts` | Cumple |
| RF-14 Historial y comparación | Columna `cerrada` de `evaluaciones`; una evaluación cerrada es de solo lectura en la base | `components/evaluaciones/{historial-evaluaciones,boton-cerrar,boton-nueva-desde}.tsx`, `components/tablero/evolucion-normas.tsx`, `services/evaluaciones.ts`, `supabase/migrations/20261206183000_evaluaciones_cerradas.sql` | CP-17 · E2E `evaluacion.spec.ts`, `tablero.spec.ts` · integración `historial.test.ts` · unitaria `evaluaciones.test.ts` | Cumple. Migración aplicada en la nube el 11 de diciembre (DOM-06) |
| RF-15 Administración de contenido y cuentas | `/admin/contenido`, `/admin/usuarios` · solo administrador · bloqueo de borrado con respuestas · siempre un administrador activo | `app/admin/contenido/`, `components/contenido/`, `domain/formularios-contenido.ts`, `services/contenido.ts`, `app/admin/usuarios/page.tsx`, `components/usuarios/`, `services/usuarios.ts`, `repositories/usuarios.ts`, `supabase/migrations/20261206011754_ultimo_administrador.sql` | CP-18, CP-19 · E2E `admin-contenido.spec.ts`, `usuarios.spec.ts` · unitarias `admin-contenido.test.ts`, `usuarios.test.ts` · integración `usuarios.test.ts` | Cumple |

## 2. Requisitos no funcionales

| Req. | Diseño | Código | Prueba | Estado |
|---|---|---|---|---|
| RNF-01 Ítem en 2 clics | «Evaluar» en la ficha abre la lista; cada opción se guarda al elegirla, sin botón «Guardar» | `components/normas/boton-evaluar.tsx`, `app/evaluaciones/nueva/route.ts`, `components/evaluaciones/opciones-respuesta.tsx` | CP-20 · E2E `evaluacion.spec.ts`, `lista-verificacion.spec.ts` | Cumple |
| RNF-02 Persistencia | Respuestas guardadas en PostgreSQL al marcarlas | `services/evaluaciones.ts`, `repositories/evaluaciones.ts` | CP-21 · E2E `evaluacion.spec.ts` · integración `historial.test.ts` | Cumple |
| RNF-03 Seguridad | Supabase Auth (contraseña cifrada) · sesión comprobada en cada ruta · políticas RLS por rol y cuenta activa | `proxy.ts`, `lib/supabase/{proxy,server}.ts`, `services/auth.ts`, `app/{login,sin-permiso}/page.tsx`, `supabase/migrations/20261205232033_politicas_rls.sql` | CP-22, CP-23 · E2E `auth.spec.ts`, `evidencias.spec.ts` · integración `rls.test.ts` · unitaria `auth.test.ts` | Cumple |
| RNF-04 Carga en menos de 2 s | Páginas renderizadas en el servidor | `app/normas/[slug]/page.tsx`, `app/evaluaciones/[id]/page.tsx`, `app/tablero/` | CP-24 · E2E `calidad.spec.ts`, `normas.spec.ts`, `biblioteca.spec.ts`, `evaluacion.spec.ts`, `tablero.spec.ts` | Cumple contra Supabase local; en la nube **POR VERIFICAR** |
| RNF-05 Mantenibilidad | Tres capas con reglas de ESLint · CI en cada pull request | `eslint.config.mjs`, `.github/workflows/ci.yml`, `README.md`, comentarios en los módulos | CP-25 · `npm run lint`, `npm run typecheck` dentro de `npm run verify` y del CI | Cumple |
| RNF-06 Portabilidad | Instalación documentada; base local con Docker | `README.md`, `.env.example`, `supabase/`, [`manual-tecnico.md`](../manuales/manual-tecnico.md) | CP-26 · manual, ver `docs/informe/pruebas.md` | Parcial: aprobada con el README en un clon limpio (DAN-08); el manual técnico ya existe y falta repetir la instalación siguiéndolo (DAN-08, sección 9 del manual) |
| RNF-07 Accesibilidad | Componentes base con foco visible y contraste en claro y oscuro · enlace «Saltar al contenido» · mapa con alternativa en texto | `components/ui/`, `components/marco/marco-app.tsx`, `app/{layout.tsx,globals.css}` | CP-27, CP-28 · E2E `calidad.spec.ts`, `estructura.spec.ts`, `smoke.spec.ts`, `mapa.spec.ts` y la prueba con axe de cada archivo | Cumple: 0 violaciones de axe |

## 3. Restricciones

| Restricción | Diseño | Código | Prueba | Estado |
|---|---|---|---|---|
| RS-01 Extensibilidad sin código | Tabla `familias`; `tipo` y `perfil_objetivo` en texto libre; ninguna regla depende de «29110» (solo aparece en el nombre de la aplicación y en ejemplos de ayuda) | `app/admin/contenido/`, `components/contenido/`, `supabase/migrations/20261205190000_esquema_inicial.sql` | CP-18 · E2E `admin-contenido.spec.ts`: la familia ISO/IEC 25010 se registra solo desde la interfaz y aparece en biblioteca, mapa, ficha, lista y tablero | Cumple |
| RS-02 Derechos de autor | Paráfrasis propia con fuentes; enlace al sitio oficial; sin PDF de normas en el repositorio | `content/iso-29110/*.json`, `scripts/verificar-enlaces.ts` | CP-03 (cada ficha cita al menos una fuente) · CP-06 · `npm run content:links` | Cumple con las 14 partes |
| RS-03 Tres capas | Presentación → negocio → datos | `eslint.config.mjs` | `npm run lint` en el CI | Cumple |
| RS-04 Herramientas gratuitas | Next.js, Supabase (plan gratuito), Vercel (plan Hobby), GitHub Actions | `package.json`, `.github/workflows/` | Revisión manual, sin prueba automatizada | Cumple |
| RS-05 Interfaz y documentación en español | Textos de la interfaz y documentos en español | `src/components/`, `src/app/`, `docs/` | Revisión manual; las pruebas E2E buscan los textos en español | Cumple |

## 4. Cobertura inversa: módulos

| Módulo | Requisitos | ¿Todos con prueba? |
|---|---|---|
| M1 Biblioteca | RF-01, RF-03 | Sí |
| M2 Ficha | RF-02 | Sí |
| M3 Acceso | RF-04 | Sí |
| M4 Lista de verificación | RF-05, RF-06, RF-07, RF-08 | Sí |
| M5 Tablero | RF-09, RF-10, RF-11, RF-12, RF-14 | Sí |
| M6 Reportes | RF-13 | Sí |
| M7 Administración | RF-15 | Sí |

Ningún requisito queda sin caso de prueba, y ningún caso de prueba de `10-casos-prueba.md` deja de apuntar a un requisito.

## 5. Pendientes al cerrar esta versión

| Pendiente | Afecta a | Responsable |
|---|---|---|
| Revisión de los borradores de diseño (sección 3 de `08-diseno-software.md`) | Columna «Diseño» | Jeancarlo (pareja de revisión de DOM-09) |
| Instalación siguiendo solo el manual técnico | RNF-06 | Danny (DAN-08) |
| Importar en la nube la 5-1-2 y la 5-1-4, y de nuevo las 4 de DAN-06 con su fecha de verificación y el acceso corregido de la 5-4 | RF-01, RF-02, RF-04 en producción | Doménica |
| Decisiones 2 a 4 del cálculo | RF-10 | Equipo, con el docente |

## 6. Historial de versiones

| Versión | Fecha | Autor | Cambio |
|---|---|---|---|
| 1.0 | 2026-12-08 | Jeancarlo | Primera versión, con el código y las pruebas de `main` al 8 de diciembre |
| 1.1 | 2026-12-13 | Jeancarlo | Las 14 partes, el diseño de DOM-09 y la migración en la nube; nueva ejecución de las pruebas y de `content:links`; fechas de verificación de los 4 enlaces de DAN-06 |
