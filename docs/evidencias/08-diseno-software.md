# Evidencia 08 · Diseño del software

| Campo | Valor |
|---|---|
| Proyecto | ISO-Guía 29110 |
| Proceso y actividad | Implementación del software (IS), actividad IS.3: análisis y diseño |
| Producto de trabajo | Diseño del software (arquitectónico y detallado) |
| Responsable | Doménica (DIS y LT) |
| Revisión | Jeancarlo (pareja de revisión), 13 de diciembre de 2026; correcciones aplicadas, falta su conformidad |
| Versión descrita | Código de `main` en el commit `3a43e32` (13 de diciembre de 2026); la aplicación es la misma que en `f1f77d6` |

> **Uso de IA.** Los documentos que indexa esta evidencia los redactó Claude Code (IA) como borrador, a partir del código y de `docs/CONTEXTO.md`. Antes de entregarlos deben revisarlos y aprobarlos personas del equipo. Esa revisión se registra en la sección 3.

## 1. Qué contiene el diseño

El diseño del software se reparte en tres documentos del informe técnico y en una carpeta de figuras:

| Documento | Contenido | Ubicación |
|---|---|---|
| Arquitectura y diseño del software | Capas y reglas de dependencia, rutas y permisos, servicios, dominio, clientes de Supabase, flujo de «marcar un ítem», seguridad en profundidad, evidencias, importación de contenido, despliegue y estado de implementación | `docs/informe/arquitectura.md` |
| Modelo de datos | Diagrama entidad-relación, diccionario de datos de las 9 tablas, reglas de integridad, seguridad a nivel de datos, cambios sobre el modelo base con su justificación y migraciones | `docs/informe/modelo-datos.md` |
| Justificación tecnológica | Criterios de selección, tecnologías con su versión y razón, riesgos y medidas | `docs/informe/justificacion.md` |
| Figuras (PNG y fuente) | Arquitectura en capas, secuencia de «marcar un ítem», despliegue y modelo E-R | `docs/informe/figuras/` |

Las figuras tienen su fuente editable al lado: los archivos `.mmd` (Mermaid) y `arquitectura-capas.html`.

## 2. Trazabilidad con los requisitos

| Requisito | Dónde se atiende en el diseño |
|---|---|
| RNF-03 Seguridad | `arquitectura.md`, secciones 5.4 y 5.6. `modelo-datos.md`, secciones 4 y 5 |
| RNF-05 Mantenibilidad | `arquitectura.md`, sección 3 (capas comprobadas por ESLint) |
| RNF-06 Portabilidad | `justificacion.md`, sección 2 (Supabase CLI y Docker). Manual técnico |
| RNF-07 Accesibilidad | `justificacion.md`, sección 2 (Tailwind, Playwright y axe) |
| RF-08 Evidencias | `arquitectura.md`, sección 5.7 |
| RF-14 Historial | `modelo-datos.md`, sección 6 (`cerrada`, `porcentaje` y `estado`) |
| Extensibilidad | `arquitectura.md`, sección 5.9. `modelo-datos.md`, sección 6 |

La matriz completa requisito, diseño, código y prueba la elabora JEA-09 en `docs/evidencias/09-matriz-trazabilidad.md`.

## 3. Registro de revisión

La verificación del diseño la hace la pareja de revisión (Doménica ↔ Jeancarlo, CONTEXTO, sección 10). Una fila por cada revisión real, con su fecha real. La del 13 de diciembre se hizo contra `main` (`a9919a8`) y llegó como documento a Doménica.

| Fecha | Documento | Revisó | Resultado | Observaciones |
|---|---|---|---|---|
| 2026-12-13 | `08-diseno-software.md` | Jeancarlo | Aprobado con observaciones | Limitación desactualizada. Aplicada |
| 2026-12-13 | `arquitectura.md` | Jeancarlo | Requiere cambios | Alcance de `requireRol`, retorno de los servicios, contenido, evaluaciones cerradas e importación. Aplicados |
| 2026-12-13 | `modelo-datos.md` y `modelo-er.mmd` | Jeancarlo | Aprobado con observaciones | Alcance de la regla del administrador y archivos de evaluaciones cerradas. Aplicados. No se aplicó la sugerencia opcional sobre la figura E-R |
| 2026-12-13 | `justificacion.md` | Jeancarlo | Aprobado con observaciones | Bibliotecas que faltaban y dependencia del proveedor, aplicadas. La nota de IA no se repone: el uso de IA se declara en `docs/informe/declaracion-ia.md` |
| 2026-12-13 | `manual-tecnico.md` | Jeancarlo | Requiere cambios | Número de normas y lo que borra la importación. Aplicados |
| 2026-12-13 | `despliegue.mmd` y `flujo-respuesta.mmd` | Jeancarlo | Aprobado | Sin observaciones |

## 4. Limitaciones conocidas del diseño documentado

- El tablero y los reportes recalculan las evaluaciones cerradas con la lista vigente, así que esas dos pantallas no conservan el resultado del cierre que pide el criterio de RF-14 (`arquitectura.md`, sección 5.11).
- Los permisos de Storage no miran si la evaluación está cerrada (`arquitectura.md`, sección 5.10).
- El modelo de datos se comparó el 13 de diciembre de 2026 con la tabla 5 de la guía del docente (`modelo-datos.md`, sección 6).
- La figura 2 (secuencia de «marcar un ítem») se actualizó el 11 de diciembre de 2026 con el disparador de evaluación cerrada y el recálculo del porcentaje (`arquitectura.md`, sección 5.5). Las figuras 3 y 4 no cambian con esas novedades; la figura 1 se corrigió el 13 de diciembre por la revisión.
- El estado de implementación se actualizó el 13 de diciembre de 2026 contra `main` (`3a43e32`). Si `main` cambia antes de entregar, hay que volver a comprobarlo y revisar los nombres de archivos y funciones citados.
