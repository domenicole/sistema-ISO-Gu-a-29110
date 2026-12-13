# Evidencia 05 · Solicitudes de cambio

| Campo | Valor |
|---|---|
| Proyecto | ISO-Guía 29110 |
| Proceso y actividad | Gestión del Proyecto (GP), actividad GP.3 (evaluación y control) |
| Producto de trabajo | Registro de solicitudes de cambio |
| Responsable | Saray (GP) |
| Línea base | [`02-plan-proyecto.md`](02-plan-proyecto.md), versión 0.1 |
| Corte | 12 de diciembre de 2026 |


## Flujo

Cada cambio de alcance, fecha, responsable o contrato (sección 7 del plan) sigue estos estados:

1. **Propuesta:** quien detecta la necesidad la describe aquí.
2. **Evaluada:** se analiza el impacto en tareas, fechas, contratos y riesgos.
3. **Aceptada** o **rechazada:** la decide el equipo. Un cambio de código se acepta al revisar y fusionar su pull request.

## Resumen

| ID | Cambio | Pidió | Fecha | Estado |
|---|---|---|---|---|
| [SC-01](#sc-01) | Bloquear en la base las evaluaciones cerradas y guardar su resultado | Saray | 2026-12-06 | Aceptada |
| [SC-02](#sc-02) | Conectar el recálculo de SAR-03 en un pull request aparte, tras DAN-01 | Saray | 2026-12-07 | Aceptada |
| [SC-03](#sc-03) | Mover la fecha de SAR-06 y redactar la 5-1-2 con la edición 2025 | Saray | 2026-12-06 | Evaluada |
| [SC-04](#sc-04) | Mover la etiqueta `v1.0` después del martes 8, 18:00 | Saray | 2026-12-08 | Propuesta |

## SC-01

**Bloquear en la base las evaluaciones cerradas y guardar su resultado**

| Campo | Valor |
|---|---|
| Pidió | Saray, para SAR-05 |
| Fecha | 6 de diciembre de 2026 |
| Tipo | Contrato del modelo de datos (`CONTEXTO.md`, sección 6) |
| Estado | Aceptada |

**Propuesta.** SAR-05 exige que una evaluación cerrada no se pueda modificar. Bloquearlo solo en la interfaz no basta: con la sesión de un evaluador se podría escribir directo en la base. Se propone la migración `supabase/migrations/20261206183000_evaluaciones_cerradas.sql`, con disparadores que impiden modificar una evaluación cerrada y agregar, cambiar o borrar sus respuestas y evidencias.

**Evaluación.**
- La carpeta `supabase/` es de Doménica (`CONTEXTO.md`, sección 3), así que el cambio necesita su revisión.
- Una migración en `main` no llega sola a producción: hay que aplicarla en la nube.
- Al cerrar, el resultado se recalcula y se guarda en la misma operación, para que la evaluación cerrada lo conserve aunque cambie la lista de verificación.

**Decisión.** Doménica revisó y fusionó el PR #18 el 6 de diciembre a las 21:00. La migración se aplicó en la nube el 11 de diciembre (`PLAN_TAREAS.md`, DOM-06).

## SC-02

**Conectar el recálculo de SAR-03 en un pull request aparte, tras DAN-01**

| Campo | Valor |
|---|---|
| Pidió | Saray |
| Fecha | 7 de diciembre de 2026 |
| Tipo | Fecha y alcance de una tarea |
| Estado | Aceptada |

**Propuesta.** El plan ponía SAR-03 el domingo 6, con el recálculo del porcentaje y el estado mediante `calcularCumplimiento` (DAN-01). DAN-01 llegó a `main` el lunes 7 a las 23:13. Se propone fusionar SAR-03 sin el recálculo y agregarlo después, junto con el resultado guardado al cerrar (SAR-05) y su prueba E2E (SAR-07).

**Evaluación.**
- Impacto: M4 funciona desde el domingo, pero el porcentaje no se guarda hasta el martes.
- DAN-04 recalculaba cada evaluación con sus respuestas para comparar el historial; con el porcentaje guardado eso ya no hace falta, aunque sigue siendo correcto.
- Riesgo R2 del plan (atraso que bloquea a otros).

**Decisión.** Danny revisó y fusionó el PR #31 el 8 de diciembre a las 09:11.

## SC-03

**Mover la fecha de SAR-06 y redactar la 5-1-2 con la edición 2025**

| Campo | Valor |
|---|---|
| Pidió | Saray |
| Fecha | 6 de diciembre de 2026; actualizada el 12 de diciembre |
| Tipo | Fecha de una tarea y edición de una fuente |
| Estado | Evaluada |

**Propuesta.** El plan ponía la 5-1-2 el domingo 6 y la 5-1-4 el lunes 7. Para redactarlas hay que cotejar las tareas con el documento oficial de ISO Publicly Available Standards, y las reglas del proyecto prohíben listarlas de memoria o con IA sin la fuente delante (`CONTEXTO.md`, sección 9). Se propone una nueva fecha: `POR VERIFICAR` con el equipo.

**Evaluación.**
- Sin la 5-1-2, la biblioteca muestra 12 de las 14 partes y JEA-03 y JEA-04 no pueden comprobar todas las fichas.
- Las pruebas usan la norma `DEMO-1`, así que la falta de la 5-1-2 no bloquea las pruebas.
- Cada JSON nuevo exige otra importación en la nube, que solo puede hacer Doménica.
- La etiqueta `v1.0` espera esta fusión (SC-04).

**Actualización (12 de diciembre).** El sitio gratuito ISO Publicly Available Standards cerró, y la edición de 2011 de la 5-1-2 está retirada. Saray obtuvo de la tienda de ISO la edición vigente, ISO/IEC 29110-5-1-2:2025, que sustituye a la de 2011, como ya hizo JEA-07 con la 5-1-1. La 5-1-4 es de pago, así que se usa su vista previa oficial (índice, introducción y alcance). Con esas fuentes se redactaron los dos JSON. Los PDF no se suben al repositorio.

**Evaluación del cambio de edición.**
- La guía del docente nombra la edición de 2011 (`CONTEXTO.md`, sección 9). Según su prólogo, la de 2025 es una revisión técnica que reformula muchas tareas y vuelve condicionales las que antes eran opcionales.
- La 5-1-2 lleva una tarea por ítem (72). La 5-1-4 tiene 10 ítems de nivel de proceso, y sus tareas quedan `POR VERIFICAR` con el documento completo.

**Decisión.** `POR VERIFICAR` con el equipo: aceptar la edición 2025 y la nueva fecha de SAR-06. Se acepta al revisar y fusionar el pull request.

## SC-04

**Mover la etiqueta `v1.0` después del martes 8, 18:00**

| Campo | Valor |
|---|---|
| Pidió | Saray |
| Fecha | 8 de diciembre de 2026 |
| Tipo | Fecha de un hito |
| Estado | Propuesta |

**Propuesta.** El plan fijó el congelamiento de código y la etiqueta `v1.0` el martes 8 a las 18:00. A esa hora faltaban DOM-09 (fusionada el sábado 12, PR #34), SAR-06 y SAR-08. Se propone crear la etiqueta y el respaldo después de la última fusión, como ya indica `06-respaldo.md`.

**Evaluación.**
- La etiqueta marca la versión que se entrega; crearla antes dejaría fuera documentos y contenido.
- Depende de SC-03.
- `POR VERIFICAR` en Moodle: la fecha real de entrega.

**Decisión.** `POR VERIFICAR` con el equipo.
