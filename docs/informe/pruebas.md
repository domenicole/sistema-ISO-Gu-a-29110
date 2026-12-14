# Pruebas

Este capítulo resume cómo se probó ISO-Guía 29110 y qué se obtuvo. El detalle está en las evidencias del ciclo de vida:

- Casos y procedimientos por requisito: [`docs/evidencias/10-casos-prueba.md`](../evidencias/10-casos-prueba.md).
- Resultados, cobertura y defectos: [`docs/evidencias/11-informe-pruebas.md`](../evidencias/11-informe-pruebas.md).

## Estrategia

| Nivel | Herramienta | Qué cubre |
|---|---|---|
| Unitarias | Vitest | Dominio puro (cálculo de cumplimiento, esquema de contenido, reglas de evidencias) y servicios con repositorios simulados |
| Integración | Vitest con la base local de Supabase | Políticas RLS, importador de contenido, historial, evidencias y cuentas |
| Extremo a extremo | Playwright con axe | Flujos completos por rol, accesibilidad en modo claro y oscuro, tiempo de carga del tablero |
| Manual | Lista de pasos | Instalación en otro equipo (portabilidad) |

Cada requisito RF y RNF tiene al menos un caso de prueba. `npm run verify` encadena lint, tipos, Vitest, compilación y Playwright, y se ejecuta antes de cada pull request.

## Resultados del 7 de diciembre de 2026

| Indicador | Resultado |
|---|---|
| Vitest | 338 aprobadas (315 unitarias y 23 de integración), 0 fallidas |
| Playwright | 100 aprobadas, 0 fallidas |
| Cobertura de líneas | 97,44 % (sentencias 95,69 %, ramas 90,34 %, funciones 93,75 %) |
| Violaciones de accesibilidad (axe) | 0 |
| Defectos registrados | 4, todos corregidos |

Los cuatro defectos fueron un desbordamiento de los filtros de brechas, un fallo al importar contenido desde las E2E en Windows y dos pruebas que suponían un comportamiento distinto al real (estado HTTP con *streaming* y foco inicial). Su corrección y la prueba que los cubre están en la sección 5 del informe de pruebas.

## Portabilidad (RNF-06, caso CP-26)

Prueba manual hecha por Danny el 7 de diciembre de 2026 en su propio equipo. Se partió de un clon limpio de la rama `feat/DAN-08-cierre` en una carpeta nueva y se siguieron solo los pasos de la sección «Instalación» del `README.md`.

| Elemento | Versión |
|---|---|
| Sistema operativo | Windows 11 Pro 10.0.26300 |
| Node.js / npm | 24.15.0 / 11.12.1 (el README pide 22.20 o superior) |
| Docker / Supabase CLI | 29.8.2 / 3.5.0 |

| Paso del README | Resultado |
|---|---|
| `git clone` | Correcto |
| `npm ci` | 509 paquetes en 3 min 6 s. Solo avisos `ERESOLVE` de dependencias *peer* de `eslint-plugin-import`, sin errores |
| `npx playwright install chromium` | Correcto |
| `cp .env.example .env.local` y completar valores | Valores tomados de `npx supabase status -o env` (base local ya levantada con `npm run db:start`) |
| Comprobación: `npm run typecheck` | Sin errores |
| Comprobación: `npm run test` | 315 aprobadas y 23 omitidas (las de integración, que piden las variables en el entorno de la terminal) |
| Comprobación: `npm run build` y `next start` | Compila; `/login` responde 200 y `/` redirige a `/login` |

**Observación.** En el primer intento se compiló antes de completar `.env.local` y todas las páginas respondieron 500 con el mensaje «Falta la variable NEXT_PUBLIC_SUPABASE_URL». No es un defecto: Next.js incrusta las variables `NEXT_PUBLIC_*` al compilar, así que hay que completar `.env.local` **antes** de `npm run build`. El manual técnico, redactado después de esta prueba, lo advierte en su paso 6.

**Resultado.** Aprobado con la guía del README. La suite completa con base local (`npm run verify` con `CI=1`) también pasa en este equipo: 338 pruebas de Vitest y 100 de Playwright.

### Repetición con el manual técnico (13 de diciembre de 2026)

La instalación se repitió siguiendo solo [`docs/manuales/manual-tecnico.md`](../manuales/manual-tecnico.md) (DOM-09), con un clon nuevo de `main` (commit `3a43e32`) y la base local recreada desde cero. El registro completo está en la sección 9 del manual.

| Parte del manual | Resultado |
|---|---|
| Sección 3, pasos 1 a 8 | Correctos. Se importaron 14 normas |
| Sección 4, los 5 puntos de comprobación | Cumplidos |
| Sección 5, `npm run verify` con el texto del 13 de diciembre (sin `CI=1`) | Lint, tipos, Vitest (342) y compilación pasan. Playwright: 23 fallidas por tiempo de espera, porque sin `CI=1` prueba contra `npm run dev` y en paralelo |
| Sección 5 corregida, `CI=1 npm run verify` (14 de diciembre) | Todo pasa: Vitest 342 y Playwright 100 |

**Resultado.** RNF-06 se cumple: el sistema se instala y funciona en otro equipo siguiendo el manual técnico. La falta de `CI=1` en la sección 5 era un defecto de la documentación, no del producto. Se corrigió en la versión 1.0 del manual (14 de diciembre de 2026) y, con el texto corregido, `verify` pasó completo.
