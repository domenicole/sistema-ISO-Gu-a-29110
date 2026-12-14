# Reporte de una organización de ejemplo (entregable 6)

La organización **«VSE de ejemplo (ficticia)»** no existe. Se creó solo para mostrar el sistema funcionando de punta a punta. Sus respuestas son inventadas y **no** describen a ninguna empresa real.

## Archivos

| Archivo | Qué es |
|---|---|
| `reporte-29110-5-1-1-2026-12-07.pdf` | Reporte PDF descargado desde el tablero (3 páginas) |
| `reporte-29110-5-1-1-2026-12-07.xlsx` | El mismo reporte en hoja de cálculo (hojas de resumen, respuestas y brechas) |
| `tablero-ejemplo.png` | Captura del detalle de la organización en el tablero, con la sesión del consultor |

Los tres archivos los generó el propio sistema. No contienen texto de las normas ISO.

## Cómo se generó

7 de diciembre de 2026, con la compilación de producción (`npm run build` y `npm start`) y la base local de Supabase:

1. Se importó el contenido con el importador del proyecto (`scripts/importar-contenido.ts`).
2. Con la cuenta de prueba del evaluador se registró la organización con 8 personas y perfil objetivo «Entrada», y se dejó como activa.
3. Se abrió ISO/IEC 29110-5-1-1, se pulsó «Evaluar» y se respondieron sus 16 ítems:

   | Respuesta | Ítems |
   |---|---|
   | Cumple (C) | GP.1.1, GP.1.2, GP.1.3, IS.1.1, IS.2.1, IS.4.1 |
   | Cumple parcialmente (P) | GP.2.1, GP.2.2, GP.3.2, IS.3.1, IS.5.1 |
   | No cumple (NC) | GP.3.1, GP.3.3 |
   | No aplica (NA) | GP.4.1, GP.4.2, IS.6.1 |

4. Se registró el detalle de GP.3.1, con responsable, observación y acción de mejora, y el de GP.3.3 sin acción de mejora. También se agregó un enlace de evidencia en GP.1.1.
5. Con la cuenta del consultor se abrió el tablero de la organización, se tomó la captura y se descargaron el PDF y el XLSX con los enlaces «Reporte».

Los pasos se ejecutaron por la interfaz con un guion temporal de Playwright, que no forma parte del repositorio.

## Cálculo a mano

Fórmula: cumplimiento = (C + 0,5 × P) / (T − NA) × 100.

| Ámbito | C | P | NC | NA | T | Cálculo | Resultado | Estado |
|---|---|---|---|---|---|---|---|---|
| Gestión del Proyecto | 3 | 3 | 2 | 2 | 10 | 4,5 / 8 | 56,25 % | En progreso |
| Implementación de Software | 3 | 2 | 0 | 1 | 6 | 4 / 5 | 80 % | Casi conforme |
| Total de la norma | 6 | 5 | 2 | 3 | 16 | 8,5 / 13 | 65,38 % | En progreso |

El PDF, el XLSX y el tablero muestran exactamente estos valores. Muestran además 7 brechas (2 NC y 5 P), 6 de ellas sin acción de mejora, y el aviso de 5 ítems «Cumple» sin evidencia.

En la captura aparece también la norma «DEMO-1», un dato de prueba que las pruebas E2E cargan en la base local. No forma parte del contenido publicado en `content/`.

# Presentación (entregable 7)

| Archivo | Qué es |
|---|---|
| `ISO-Guia-29110-presentacion.pptx` | Diapositivas de la exposición de 10 minutos (11 diapositivas), para abrir en PowerPoint |
| `ISO-Guia-29110-presentacion.pdf` | La misma presentación en PDF |

El contenido sigue [`docs/presentacion/diapositivas.md`](../presentacion/diapositivas.md) y la demostración, [`docs/presentacion/guion-demo.md`](../presentacion/guion-demo.md). Las cifras de pruebas se copian del informe de pruebas del 7 de diciembre ([`11-informe-pruebas.md`](../evidencias/11-informe-pruebas.md)) y las capturas son las del manual de usuario ([`docs/manuales/capturas/`](../manuales/capturas/)). Las diapositivas no contienen texto de las normas ISO.

# Carpeta de evidencias del Perfil Básico (entregable 4)

| Archivo | Qué es |
|---|---|
| `evidencias-perfil-basico.pdf` | Los 15 productos de trabajo de [`docs/evidencias/`](../evidencias/) en un solo PDF, con portada e índice |

Reproduce los Markdown de la carpeta tal como quedaron al cierre del 14 de diciembre de 2026, con el acta de aceptación firmada. Los enlaces del PDF llevan a cada archivo en GitHub.
