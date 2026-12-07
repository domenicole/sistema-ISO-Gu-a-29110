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
