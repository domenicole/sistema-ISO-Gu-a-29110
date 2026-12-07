# Enunciado del trabajo · ISO-Guía 29110

| Campo | Valor |
|---|---|
| Producto de trabajo | Enunciado del trabajo (ISO/IEC 29110, Perfil Básico, actividad GP.1) |
| Versión | 0.1 (borrador para revisión del equipo) |
| Fecha | 6 de diciembre de 2026 |
| Elaboró | Saray (GP, gestión del proyecto) |
| Fuente | Guía del docente publicada en Moodle, resumida por el equipo en [`docs/CONTEXTO.md`](../CONTEXTO.md). La guía no se sube al repositorio. |

## 1. Datos del encargo

| Campo | Valor |
|---|---|
| Asignatura | Aseguramiento de la Calidad del Software, NRC 36844/5 |
| Docente | Ing. Diego Gamboa Mgtr. |
| Equipo | Doménica, Jeancarlo, Saray y Danny |
| Cliente (CL) | **POR VERIFICAR**: se acuerda con el docente quién cumple el rol y firma el acta de aceptación |
| Fecha de entrega | Miércoles 9 de diciembre de 2026 (**POR VERIFICAR** en Moodle) |
| Congelamiento de código | Martes 8 de diciembre de 2026, 18:00 |
| Repositorio | `domenicole/sistema-ISO-Gu-a-29110` (público) |

## 2. Objetivo

Construir una aplicación web que:

1. presente la familia ISO/IEC 29110 como un libro digital;
2. dé acceso al documento oficial de cada parte respetando los derechos de autor;
3. permita autoevaluar organizaciones con listas de verificación; y
4. muestre el estado de aplicación en un tablero con reportes.

El propio proyecto se gestiona con el Perfil Básico de ISO/IEC 29110, y sus productos de trabajo se entregan como evidencia.

## 3. Alcance

### Módulos

M1 a M5 son indispensables para aprobar; M6 y M7 completan la nota máxima.

| Módulo | Mínimo exigido |
|---|---|
| M1 Biblioteca | Índice general, navegación por capítulos, buscador por palabra clave, mapa de la familia |
| M2 Ficha | Código, título, edición, propósito, introducción, audiencia, perfiles, contenido principal, normas vinculadas |
| M3 Acceso | Botón «Descargar o consultar norma» con enlace oficial o copia institucional autorizada |
| M4 Lista de verificación | Cumple / Cumple parcialmente / No cumple / No aplica; evidencias, responsables, fechas, observaciones |
| M5 Tablero | Porcentaje, estado, gráficos de avance, brechas pendientes |
| M6 Reportes | Estado de cada norma a PDF o XLSX, con fecha y responsable |
| M7 Administración | Altas, cambios y bajas de normas, apartados e ítems; roles administrador, evaluador y consultor |

Además, el sistema debe permitir registrar otras familias de normas (por ejemplo ISO 9001 o ISO/IEC 25010) desde la administración, sin cambiar el código.

Los requisitos funcionales (RF-01 a RF-15) y no funcionales (RNF-01 a RNF-07) están en la sección 4 de [`CONTEXTO.md`](../CONTEXTO.md). Su especificación verificada es otro producto de trabajo (IS.2, `07-especificacion-requisitos.md`).

### Fuera del alcance

- Subir al repositorio los PDF de las normas ISO o enlazar copias no autorizadas.
- Registro público de usuarios: las cuentas las crea el administrador.

## 4. Entregables

| N.º | Entregable | Responsable de cierre |
|---|---|---|
| 1 | Repositorio con commits de las 4 personas | Todos |
| 2 | Sistema desplegado con usuario de prueba para el docente | Doménica |
| 3 | Informe técnico en PDF (APA 7): introducción, requisitos, arquitectura, modelo de datos, justificación y pruebas | Saray ensambla |
| 4 | Carpeta de evidencias del Perfil Básico | Saray ensambla |
| 5 | Manual de usuario y manual técnico (PDF) | Saray y Doménica |
| 6 | Reporte de una organización de ejemplo generado por el sistema | Danny |
| 7 | Presentación y demostración de 10 minutos | Todos (2,5 min por persona) |

## 5. Instrucciones de entrega

- Los PDF finales se versionan solo en `docs/entregables/`.
- El informe sigue APA 7: Times New Roman 12, interlineado 1,5 y sangría de 1,27 cm.
- El informe declara el uso de IA e indica en qué partes se usó. El resumen lo redacta el equipo.
- Toda información sobre las normas cita su fuente. El texto de las normas se parafrasea; no se copia.
- La contraseña del usuario de prueba del docente se envía por Moodle. No se escribe en el repositorio.
- El repositorio es público: no contiene secretos, cédulas, teléfonos ni correos personales.
- Cada integrante demuestra su aporte con sus commits y en la exposición.
- Actas, reportes y firmas reflejan reuniones y hechos reales, con su fecha real.

## 6. Criterios de evaluación

| Criterio | Peso |
|---|---|
| Biblioteca y fichas (M1, M2) | 20 % |
| Listas de verificación (M4) | 20 % |
| Estado y tablero (M5) | 15 % |
| Acceso a documentos (M3) | 10 % |
| Reportes y administración (M6, M7) | 10 % |
| Calidad técnica (capas, pruebas, repositorio, README) | 10 % |
| Evidencias ISO/IEC 29110 | 10 % |
| Presentación | 5 % |

## 7. Puntos por confirmar con el docente

1. La guía indica grupos de 3 estudiantes; el equipo es de 4. **POR VERIFICAR**
2. La fecha de entrega en Moodle (el equipo trabaja con el 9 de diciembre). **POR VERIFICAR**
3. Quién actúa como cliente (CL) y firma el acta de aceptación. **POR VERIFICAR**
4. Las decisiones del equipo sobre el cálculo que la guía no define (sección 5 de `CONTEXTO.md`). **POR VERIFICAR**

## 8. Revisión

| Versión | Fecha | Autor | Cambio |
|---|---|---|---|
| 0.1 | 2026-12-06 | Saray | Primera versión, a partir de la guía del docente y `CONTEXTO.md` |

La revisión del enunciado con el equipo y con el cliente se registra en el acta correspondiente (`03-actas/`).
