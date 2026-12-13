# Requisitos

Este capítulo resume qué debe hacer ISO-Guía 29110 y cómo se obtuvieron sus requisitos. El detalle, con el criterio de aceptación de cada uno, está en las evidencias del ciclo de vida:

- Especificación de requisitos: [`docs/evidencias/07-especificacion-requisitos.md`](../evidencias/07-especificacion-requisitos.md).
- Relación de cada requisito con el diseño, el código y las pruebas: [`docs/evidencias/09-matriz-trazabilidad.md`](../evidencias/09-matriz-trazabilidad.md).

## Origen

Los requisitos salen de la guía del trabajo entregada por el docente. El equipo los resumió con sus propias palabras en `docs/CONTEXTO.md` el 5 de diciembre de 2026, primer día del proyecto, y les asignó un identificador (RF para los funcionales, RNF para los no funcionales). Donde la guía no definía un caso, por ejemplo cómo clasificar un porcentaje de 39,5 %, el equipo tomó una decisión y la dejó escrita para el informe y las pruebas.

Siguiendo el Perfil Básico de ISO/IEC 29110 (actividad IS.2), la especificación la redacta el analista (AN), la verifica el equipo y la valida el cliente (CL).

## Módulos

| Módulo | Qué ofrece | Requisitos |
|---|---|---|
| M1 Biblioteca | Índice por grupos, navegación por capítulos, buscador y mapa de la familia | RF-01, RF-03 |
| M2 Ficha | Datos de cada parte, introducción propia y fuentes | RF-02 |
| M3 Acceso | Enlace al documento oficial con su tipo de acceso | RF-04 |
| M4 Lista de verificación | Organizaciones, evaluación por ítem y evidencias | RF-05 a RF-08 |
| M5 Tablero | Porcentaje, estado, gráficos, brechas e historial | RF-09 a RF-12, RF-14 |
| M6 Reportes | Descarga en PDF y hoja de cálculo | RF-13 |
| M7 Administración | Contenido, cuentas y roles | RF-15 |

M1 a M5 son indispensables; M6 y M7 completan el alcance.

## Requisitos no funcionales

| ID | Atributo | Criterio |
|---|---|---|
| RNF-01 | Usabilidad | Un ítem se marca desde la ficha en 2 clics |
| RNF-02 | Persistencia | Las evaluaciones se conservan al cerrar y volver a abrir |
| RNF-03 | Seguridad | Contraseña cifrada y permisos por rol en el servidor y en la base |
| RNF-04 | Rendimiento | Ficha y lista de verificación en menos de 2 s |
| RNF-05 | Mantenibilidad | Git, README, comentarios, lint y tipos sin errores |
| RNF-06 | Portabilidad | Instalación en otro equipo siguiendo el manual técnico |
| RNF-07 | Accesibilidad | WCAG 2 A y AA en modo claro y oscuro, uso con teclado |

## Restricciones que guiaron el diseño

- **Extensibilidad.** Otra familia de normas se registra desde la administración, sin cambiar código. Por eso ninguna regla del sistema depende de «29110»: los grupos y perfiles salen de los datos.
- **Derechos de autor.** El sistema no guarda el texto de las normas: las fichas son paráfrasis propias con fuentes citadas y el acceso al documento es un enlace al sitio oficial.
- **Tres capas.** Presentación, negocio y datos separados, con reglas de ESLint que lo hacen cumplir.

## Cálculo del cumplimiento

```
Cumplimiento (%) = (C + 0,5 × P) / (T − NA) × 100
```

El porcentaje se traduce en un estado: No iniciado, En inicio (hasta 39 %), En progreso (40 % a 79 %), Casi conforme (80 % a 99 %) y Conforme (100 %). Las decisiones para los casos límite están en la sección 6 de la especificación.

## Verificación y validación

Cada requisito tiene al menos un caso de prueba automatizado o manual (ver el capítulo de pruebas).

El equipo verifica la especificación y el cliente, Danny Ayuquina (acuerdo A6 del acta de inicio), la valida. Ambas revisiones están **POR VERIFICAR**: se registran en las secciones 8 y 9 de la especificación con la fecha y el resultado reales.
