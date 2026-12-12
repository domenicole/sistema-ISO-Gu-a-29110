# Evidencia 08 · Diseño del software

| Campo | Valor |
|---|---|
| Proyecto | ISO-Guía 29110 |
| Proceso y actividad | Implementación del software (IS), actividad IS.3: análisis y diseño |
| Producto de trabajo | Diseño del software (arquitectónico y detallado) |
| Responsable | Doménica (DIS y LT) |
| Revisión | Jeancarlo (pareja de revisión), pendiente |
| Versión descrita | Código de `main` en el commit `f1f77d6` (8 de diciembre de 2026) |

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

La verificación del diseño la hace la pareja de revisión (Doménica ↔ Jeancarlo, CONTEXTO, sección 10). **No se ha registrado ninguna revisión todavía.** Completar una fila por cada revisión real, con su fecha real.

| Fecha | Documento | Revisó | Resultado | Observaciones |
|---|---|---|---|---|
| POR COMPLETAR | | | | |

## 4. Limitaciones conocidas del diseño documentado

- El contenido de las partes `29110-5-1-2` y `29110-5-1-4` (SAR-06) aún no está en `main`. Los documentos lo indican en `arquitectura.md`, sección 7.
- La comparación del modelo de datos con el de la guía del docente está `POR VERIFICAR` (`modelo-datos.md`, sección 6).
- La figura 2 (secuencia de «marcar un ítem») no dibuja el disparador de evaluación cerrada ni el recálculo del porcentaje que ahora siguen al guardado; esos pasos están solo en el texto (`arquitectura.md`, sección 5.5). `POR COMPLETAR`: añadirlos a `figuras/flujo-respuesta.mmd` y volver a generar el PNG. Las figuras 1, 3 y 4 no cambian con esas novedades.
- El estado de implementación se actualizó el 11 de diciembre de 2026 contra `main` (`f1f77d6`). Si `main` cambia antes de entregar, hay que volver a comprobarlo y revisar los nombres de archivos y funciones citados.
