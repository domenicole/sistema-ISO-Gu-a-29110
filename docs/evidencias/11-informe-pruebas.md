# Informe de pruebas · ISO-Guía 29110

| Campo | Valor |
|---|---|
| Producto de trabajo | Informe de pruebas (ISO/IEC 29110, Perfil Básico, actividades IS.4 e IS.5) |
| Versión | 1.0 |
| Fecha | 7 de diciembre de 2026 |
| Elaboró | Danny (PR y pruebas) |
| Base | Casos de [`10-casos-prueba.md`](10-casos-prueba.md) |
| Versión probada | Rama `feat/DAN-08-cierre`, commit `4b2e5bb` (incluye el contenido de DAN-06) |

## 1. Entorno de ejecución

| Elemento | Versión |
|---|---|
| Sistema operativo | Windows 11 Pro 10.0.26300 |
| Node.js / npm | 24.15.0 / 11.12.1 |
| Docker | 29.8.2 |
| Supabase CLI (base local) | 3.5.0 |
| Next.js | 16.5.0 (Turbopack) |
| Vitest | 5.1.2 (cobertura con v8) |
| Playwright | Chromium, con `@axe-core/playwright` |

Las variables de la base local se exportaron desde `npx supabase status -o env` y se ejecutó `npm run verify` con `CI=1`, de modo que las E2E corrieron sobre la compilación de producción.

## 2. Resultado general

| Etapa de `npm run verify` | Resultado |
|---|---|
| Lint (`eslint`, incluye la regla de capas) | Sin errores |
| Tipos (`next typegen && tsc --noEmit`) | Sin errores |
| Vitest | 25 archivos, **338 pruebas aprobadas**, 0 fallidas, 0 omitidas |
| Compilación (`next build`) | Correcta, 14 páginas generadas |
| Playwright | **100 pruebas aprobadas** en 3,9 min, 0 fallidas |
| Código de salida | 0 |

Cobertura de Vitest (`npx vitest run --coverage`, informe `text-summary`):

| Métrica | Cubierto | Porcentaje |
|---|---|---|
| Sentencias | 645 / 674 | 95,69 % |
| Ramas | 337 / 373 | 90,34 % |
| Funciones | 180 / 192 | 93,75 % |
| Líneas | 533 / 547 | 97,44 % |

Sin las variables de la base local, Vitest omite las 23 pruebas de integración y aprueba las 315 unitarias. Así se ejecuta en una máquina sin Docker.

## 3. Detalle por archivo

### 3.1 Vitest: unitarias (315)

| Archivo | Pruebas | Archivo | Pruebas |
|---|---|---|---|
| `admin-contenido.test.ts` | 13 | `lista-verificacion.test.ts` | 8 |
| `auth.test.ts` | 11 | `mapa.test.ts` | 12 |
| `biblioteca.test.ts` | 13 | `navegacion.test.ts` | 13 |
| `brechas.test.ts` | 8 | `organizaciones.test.ts` | 26 |
| `contenido-servicio.test.ts` | 4 | `reglas-evidencias.test.ts` | 18 |
| `contenido.test.ts` | 14 | `reportes.test.ts` | 10 |
| `cumplimiento.test.ts` | 33 | `ruta-evaluar.test.ts` | 4 |
| `enlaces.test.ts` | 18 | `tablero.test.ts` | 11 |
| `evaluaciones.test.ts` | 50 | `usuarios.test.ts` | 17 |
| `evidencias.test.ts` | 29 | `formato.test.ts` | 3 |

### 3.2 Vitest: integración contra la base local (23)

| Archivo | Pruebas |
|---|---|
| `evidencias.test.ts` | 4 |
| `historial.test.ts` | 4 |
| `importador.test.ts` | 2 |
| `rls.test.ts` | 10 |
| `usuarios.test.ts` | 3 |

### 3.3 Playwright: extremo a extremo (100)

| Archivo | Pruebas | Archivo | Pruebas |
|---|---|---|---|
| `admin-contenido.spec.ts` | 8 | `lista-verificacion.spec.ts` | 3 |
| `auth.spec.ts` | 24 | `mapa.spec.ts` | 5 |
| `biblioteca.spec.ts` | 10 | `normas.spec.ts` | 8 |
| `calidad.spec.ts` | 4 | `reportes.spec.ts` | 4 |
| `estructura.spec.ts` | 7 | `smoke.spec.ts` | 3 |
| `evaluacion.spec.ts` | 7 | `tablero.spec.ts` | 7 |
| `evidencias.spec.ts` | 4 | `usuarios.spec.ts` | 6 |

Las pruebas de accesibilidad con axe se repiten en modo claro y oscuro, por eso algunos archivos suman más ejecuciones que bloques `test(...)`.

## 4. Resultado por caso de prueba

Todos los casos automatizados de `10-casos-prueba.md` (CP-01 a CP-25, CP-27 y CP-28) quedaron **aprobados** en esta ejecución. El caso manual CP-26 (portabilidad, RNF-06) se registra en [`docs/informe/pruebas.md`](../informe/pruebas.md), sección «Portabilidad».

## 5. Defectos encontrados y corregidos

| # | Defecto | Cómo se detectó | Corrección | Prueba que lo cubre | Commit |
|---|---|---|---|---|---|
| D-01 | El formulario de filtros de brechas se salía de la tarjeta del tablero | Revisión visual del tablero (M5) | La cuadrícula pasa de 5 a 3 columnas y la casilla y los botones van en una fila que se ajusta al ancho | `tablero.spec.ts`, «las brechas se filtran…» | `3272981` (Danny, DAN-07) |
| D-02 | Las E2E no podían importar el contenido en Windows porque llamaban a `npx` (en Windows es `npx.cmd`) | Ejecución de `npm run test:e2e` en Windows | El importador se lanza con Node y el CLI de `tsx`, sin `npx` | `biblioteca.spec.ts` | `e3ef39b` (Jeancarlo, JEA-08) |
| D-03 | La prueba de «organización inexistente» esperaba un estado HTTP 404, pero con *streaming* la respuesta llega con estado 200 | Ejecución de `tablero.spec.ts` | La prueba comprueba el encabezado «Página no encontrada» en vez del estado | `tablero.spec.ts`, «una organización que no existe…» | `682219d` (Danny, DAN-07) |
| D-04 | La prueba de navegación con teclado tras el acceso no encontraba el foco inicial esperado | Ejecución de `calidad.spec.ts` | La prueba abre `/` antes de recorrer con Tab | `calidad.spec.ts` | `a361492` (Danny, DAN-07) |

D-01 y D-02 son defectos del producto o de su entorno. D-03 y D-04 son defectos de las propias pruebas y no afectan al usuario. Al cierre de esta ejecución no hay defectos abiertos.

## 6. Conclusión

El producto cumple los criterios de aceptación de la sección 4 de los casos de prueba: todas las pruebas automatizadas aprueban con la base local activa y ninguna se omite, axe no reporta violaciones y cada defecto queda registrado con su corrección y su prueba. La cobertura de líneas es del 97,44 %. Falta la aceptación del cliente, que se registra en [`15-acta-aceptacion.md`](15-acta-aceptacion.md).

## 7. Repetición sobre `main` (13 de diciembre de 2026)

Con todas las tareas ya fusionadas, se repitió la ejecución en un clon nuevo de `main` (commit `3a43e32`) y con la base local recreada desde cero, siguiendo el manual técnico. El entorno es el de la sección 1. El registro completo está en la sección 9 del manual.

| Etapa | Resultado |
|---|---|
| Lint, tipos y compilación | Sin errores |
| Vitest | 25 archivos, **342 pruebas aprobadas** (4 más que el 7 de diciembre), ninguna omitida |
| Playwright con `CI=1` | **100 pruebas aprobadas** en 4,5 min |
| Playwright sin `CI=1` (como decía el manual el 13 de diciembre) | 55 aprobadas, 23 fallidas por tiempo de espera y 22 sin ejecutar |

La cobertura no se volvió a medir en esta ejecución.

| # | Defecto | Cómo se detectó | Corrección | Estado |
|---|---|---|---|---|
| D-05 | El manual técnico (sección 5) indicaba `npm run verify` sin `CI=1`. Así Playwright prueba contra el servidor de desarrollo y en paralelo, y muchas pruebas agotan el tiempo | Prueba de instalación con el manual (CP-26) | Escribir `CI=1 npm run verify` en la sección 5 y agregar el síntoma a la sección 8 | **Corregido** en la versión 1.0 del manual (14 de diciembre de 2026). Con el texto corregido, `CI=1 npm run verify` pasó completo: Vitest 342 y Playwright 100 |

No quedan defectos abiertos, ni del producto ni de la documentación.
