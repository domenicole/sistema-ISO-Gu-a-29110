# Evidencia 04 · Reportes de avance

| Campo | Valor |
|---|---|
| Proyecto | ISO-Guía 29110 |
| Proceso y actividad | Gestión del Proyecto (GP), actividades GP.2 (ejecución del plan) y GP.3 (evaluación y control) |
| Producto de trabajo | Reportes de avance: plan frente a lo real y acciones correctivas |
| Responsable | Saray (GP) |
| Línea base | [`02-plan-proyecto.md`](02-plan-proyecto.md), versión 0.1, y el calendario de [`PLAN_TAREAS.md`](../PLAN_TAREAS.md) |
| Corte | 12 de diciembre de 2026, `main` en `79dede8` (PR #34) |


## Cómo se mide

- **Planificado:** las tareas del calendario del plan para ese día.
- **Real:** los pull requests fusionados en `main` ese día (hora de Ecuador, UTC−5) y los commits de cada integrante con fecha de autor de ese día.
- Una tarea se cuenta como terminada cuando su casilla está marcada en `PLAN_TAREAS.md`. Una tarea fusionada con algo pendiente (por ejemplo, un acta sin datos reales) se cuenta como **parcial**.
- `DOM-01` se subió directo a `main` al crear el repositorio, antes de exigir pull requests.

## Resumen

| Día | Planificadas | Terminadas o parciales del día | Adelantadas de otros días | Atrasadas al cierre del día |
|---|---|---|---|---|
| Sáb 5 | 7 | 5 (DOM-01, 02, 03, JEA-01, 02) | 4 (DOM-04, 05; JEA-03 y 04 con el código listo) | SAR-01, DAN-01 |
| Dom 6 | 12 | 3 (DOM-06, SAR-02, SAR-03 sin recálculo) | 8 (DOM-07, JEA-05, 06, 07, 08, SAR-04, 05, 07) y SAR-01 parcial | SAR-06, JEA-09, DAN-01, 02, 03, 06 |
| Lun 7 | 11 | 4 (DAN-04, 05; DAN-06 y 08 parciales) y las atrasadas DAN-01, 02, 03 | 2 (DOM-08, DAN-07) | SAR-06, JEA-09 |
| Mar 8 | 8 y `v1.0` | JEA-09 parcial (especificación) | — | SAR-06, SAR-08, DOM-09, `v1.0` |

Al 12 de diciembre siguen con la casilla abierta en `PLAN_TAREAS.md`: DOM-09, JEA-03, JEA-04, JEA-08, JEA-09, SAR-01, SAR-06, SAR-08, DAN-06 y DAN-08.

Commits de cada integrante en `main` por día (sin contar fusiones):

| Integrante | Sáb 5 | Dom 6 | Lun 7 | Mar 8 | Vie 11 | Total |
|---|---|---|---|---|---|---|
| Doménica | 15 | 6 | 0 | 0 | 5 | 26 |
| Jeancarlo | 10 | 9 | 1 | 5 | 0 | 25 |
| Saray | 0 | 14 | 8 | 0 | 0 | 22 |
| Danny | 0 | 0 | 25 | 0 | 0 | 25 |

## Reporte 1 · Sábado 5 de diciembre de 2026

**Meta del plan:** base, inicio de sesión y contratos en `main`.

| Tarea planificada | Real |
|---|---|
| DOM-01, DOM-02, DOM-03 | Fusionadas (PR #1 a las 14:14 y #2 a las 16:40) |
| JEA-01, JEA-02 | Fusionadas (PR #3 y #4, 18:13) |
| SAR-01 | No fusionada. El enunciado y el plan se suben el domingo |
| DAN-01 | No fusionada. Sin commits ese día |

Adelantos: DOM-04 (PR #5), JEA-03 (PR #6), DOM-05 (PR #7) y JEA-04 (PR #8).

**Desviaciones y riesgos.** El atraso de DAN-01 activa el riesgo R2 del plan: bloquea el recálculo de SAR-03, el cierre de SAR-05 y el tablero de DAN-02.

**Acción correctiva (GP.3).** Según el plan (sección 2), SAR-03 y SAR-05 se programan contra la firma del contrato de `calcularCumplimiento` (`CONTEXTO.md`, sección 5) y el recálculo se conecta cuando DAN-01 llegue a `main`.

## Reporte 2 · Domingo 6 de diciembre de 2026

**Meta del plan:** primer despliegue; M1 a M4 navegables.

| Tarea planificada | Real |
|---|---|
| DOM-04, DOM-05 | Ya estaban fusionadas el sábado |
| DOM-06 | Fusionada (PR #9, 09:44); el cierre del despliegue sigue abierto |
| JEA-03, JEA-04 | Ya estaban fusionadas el sábado |
| JEA-09 | Sin fusionar |
| SAR-02, SAR-03 | Fusionadas (PR #10 y #11, 09:44). SAR-03 sin el recálculo del porcentaje, que depende de DAN-01 |
| SAR-06 | Sin empezar: falta el documento oficial de ISO para cotejar las tareas de la 5-1-2 |
| DAN-02, DAN-03, DAN-06 | Sin fusionar. DAN-01 sigue pendiente |

Adelantos: SAR-04 (PR #12), JEA-05, JEA-07, JEA-06, JEA-08 y DOM-07 (PR #13 a #17), y por la noche SAR-05, SAR-01 y SAR-07 (PR #18 a #20, 21:00).

La meta se cumple en parte: M1 a M4 están en `main` y desplegados, pero el porcentaje de la lista de verificación aún no se calcula.

**Desviaciones.**
- SAR-01 se fusiona con el enunciado y el plan, sin el acta de inicio: faltan los asistentes, la fecha y los acuerdos reales de la reunión.
- SAR-05 necesita un cambio en el modelo de datos (bloqueo de una evaluación cerrada). Se registra como [SC-01](05-solicitudes-cambio.md#sc-01).
- SAR-06 se atrasa por falta de la fuente. Se registra como [SC-03](05-solicitudes-cambio.md#sc-03).

**Acciones correctivas (GP.3).**
- Danny prioriza DAN-01 al día siguiente, porque desbloquea a tres tareas.
- Saray no redacta la 5-1-2 de memoria (regla de `CONTEXTO.md`, sección 9) hasta conseguir el documento.

## Reporte 3 · Lunes 7 de diciembre de 2026

**Meta del plan:** M1 a M7 completos y contenido cargado.

| Tarea planificada | Real |
|---|---|
| DOM-07 | Ya fusionada el domingo |
| JEA-05, JEA-06, JEA-07 | Ya fusionadas el domingo. Además, un arreglo de JEA-08 para Windows (PR #22) |
| SAR-04, SAR-05 | Ya fusionadas el domingo |
| SAR-06 | Sin fusionar |
| DAN-04, DAN-05, DAN-06, DAN-08 | Fusionadas a las 23:13 y 23:14 (PR #23 a #30), junto con las atrasadas DAN-01, DAN-02 y DAN-03, y con DAN-07 adelantada. Saray revisó y fusionó DAN-01 (PR #23). DAN-06 queda abierta por las fechas de verificación de los enlaces, y DAN-08 por el acta de aceptación |

Adelanto: DOM-08 (PR #21, 09:55).

**Desviaciones.**
- Como el porcentaje guardado aún no se recalculaba, DAN-04 compara el historial recalculando cada evaluación con sus respuestas.
- El contenido no está completo: faltan la 5-1-2 y la 5-1-4 (SAR-06), y las 4 normas de DAN-06 no están importadas en la nube.

**Acciones correctivas (GP.3).**
- Saray conecta el recálculo (SAR-03), el resultado guardado al cerrar (SAR-05) y la prueba E2E del porcentaje (SAR-07) esa misma noche, en el PR #31. Se registra como [SC-02](05-solicitudes-cambio.md#sc-02).

## Reporte 4 · Martes 8 de diciembre de 2026

**Meta del plan:** pruebas, documentos y versión `v1.0` a las 18:00.

| Tarea planificada | Real |
|---|---|
| DOM-08 | Ya fusionada el lunes |
| DOM-09 | Sin fusionar (se fusiona el sábado 12, PR #34) |
| JEA-08 | Fusionada el domingo; su casilla sigue abierta |
| JEA-09 | Especificación fusionada (PR #33, 11:54); queda la validación del equipo y del cliente |
| SAR-07 | Fusionada el domingo; el PR #31 (09:11) agrega la comprobación del porcentaje |
| SAR-08 | Sin fusionar |
| DAN-07, DAN-08 | Fusionadas el lunes; el acta de aceptación de DAN-08 sigue pendiente de firma |
| Etiqueta `v1.0` | No se creó |

También se fusionó una prueba del tablero de JEA-06 (PR #32).

**Desviaciones.** La meta no se cumple: faltan SAR-06, SAR-08, DOM-09 y la etiqueta `v1.0`. Se registra como [SC-04](05-solicitudes-cambio.md#sc-04).

**Acción correctiva (GP.3).** La etiqueta `v1.0` y el respaldo (`git bundle`) se mueven a después de la última fusión, como ya propone `06-respaldo.md`.

## Reporte 5 · Corte del sábado 12 de diciembre de 2026

| Tarea | Estado |
|---|---|
| DOM-06 | La migración `evaluaciones_cerradas` (SC-01) y las 4 normas de DAN-06 se aplicaron en la nube el viernes 11 |
| DOM-09 | Fusionada (PR #34, 13:45), con borradores sin revisar; quedan la revisión de Jeancarlo, la prueba de instalación de Danny, el respaldo y `v1.0` |
| SAR-01 | Acta de inicio redactada con los datos reales de la reunión; faltan las firmas |
| SAR-06 | En curso: Saray consiguió la edición 2025 de la 5-1-2 (sustituye a la de 2011) y la vista previa oficial de la 5-1-4, que es de pago |
| SAR-08 | En curso: este reporte y las solicitudes de cambio; faltan el manual de usuario, el informe ensamblado y la carpeta de evidencias |

**Pendientes del equipo para cerrar:**
1. Revisión de la pareja del contenido de la 5-1-2 y la 5-1-4 (SAR-06) e importación a la nube.
2. Fechas de `enlaceVerificadoEl` de DAN-06 y nueva importación.
3. Revisión de los borradores  (DOM-09, JEA-09 y SAR-08).
4. Etiqueta `v1.0` y respaldo después de la última fusión.
5. Acta de aceptación firmada por el cliente (Danny, acuerdo A6 del acta de inicio).


