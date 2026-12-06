# Plan del proyecto · ISO-Guía 29110

| Campo | Valor |
|---|---|
| Producto de trabajo | Plan del proyecto (ISO/IEC 29110, Perfil Básico, actividad GP.1) |
| Versión | 0.1 (borrador para revisión del equipo) |
| Fecha | 6 de diciembre de 2026 |
| Elaboró | Saray (GP, gestión del proyecto) |
| Base | [`01-enunciado-trabajo.md`](01-enunciado-trabajo.md) y el detalle de tareas de [`docs/PLAN_TAREAS.md`](../PLAN_TAREAS.md) |

Este documento es la línea base del proyecto. El avance real se compara con él en los reportes de avance (`04-reportes-avance.md`, GP.2 y GP.3), y sus cambios se tramitan como solicitudes de cambio (`05-solicitudes-cambio.md`).

## 1. Equipo y roles

| Integrante | Rol ISO/IEC 29110 | Área de trabajo |
|---|---|---|
| Doménica | LT (líder técnico), DIS (diseño) | Base de datos, seguridad, usuarios, despliegue |
| Jeancarlo | AN (análisis) | Biblioteca, fichas, acceso a documentos, administración de contenido |
| Saray | GP (gestión del proyecto) | Organizaciones, listas de verificación, evidencias, historial |
| Danny | PR y pruebas | Cálculo, tablero, brechas, reportes, calidad |

Todo el equipo cumple además el rol PR (programación). El rol CL (cliente) está **POR VERIFICAR** con el docente.

Parejas de revisión de pull requests: Doménica con Jeancarlo, y Saray con Danny.

## 2. Tareas y estimaciones

Cada tarea tiene un identificador con las iniciales de su responsable. El detalle de cada una (archivos, qué hacer, cuándo está terminada) está en `PLAN_TAREAS.md`.

La estimación de cada tarea es el día planificado y su tamaño en commits previstos. Los commits son una referencia de equilibrio entre integrantes, no una cuota. No se estimaron horas por tarea (**POR VERIFICAR**: si el docente exige esfuerzo en horas, el equipo lo agrega en la reunión de revisión del plan).

### Doménica

| Tarea | Día planificado | Commits previstos |
|---|---|---|
| DOM-01 Configuración base del repositorio | Sáb 5 | 4 |
| DOM-02 Esquema de base de datos y datos de desarrollo | Sáb 5 | 3 |
| DOM-03 Autenticación y roles | Sáb 5 | 2 |
| DOM-04 Políticas RLS y almacenamiento de evidencias | Dom 6 | 2 |
| DOM-05 Administración de usuarios | Dom 6 | 1 |
| DOM-06 Despliegue | Dom 6 (cierre Mar 8) | 1 |
| DOM-07 Contenido: 1-1, 1-2, 2-1, 3-1 | Lun 7 | 4 |
| DOM-08 Pruebas E2E de acceso por rol | Mar 8 | 1 |
| DOM-09 Documentos técnicos | Mar 8 | 2 |
| **Total** | | **20** |

### Jeancarlo

| Tarea | Día planificado | Commits previstos |
|---|---|---|
| JEA-01 Estructura de la aplicación y componentes base | Sáb 5 | 2 |
| JEA-02 Esquema de contenido, servicio e importador | Sáb 5 | 2 |
| JEA-03 Biblioteca: índice y buscador | Dom 6 | 2 |
| JEA-04 Ficha y acceso al documento | Dom 6 | 2 |
| JEA-05 Mapa de la familia | Lun 7 | 1 |
| JEA-06 Administración de contenido | Lun 7 | 3 |
| JEA-07 Contenido: 3-2, 4-1, 5-1-1, 5-1-3 | Lun 7 | 4 |
| JEA-08 Pruebas E2E de biblioteca y enlaces | Mar 8 | 1 |
| JEA-09 Requisitos, trazabilidad y presentación | Dom 6 (especificación) y Mar 8 | 3 |
| **Total** | | **20** |

### Saray

| Tarea | Día planificado | Commits previstos |
|---|---|---|
| SAR-01 Documentos de inicio (enunciado, plan y acta) | Sáb 5 | 2 |
| SAR-02 Organizaciones o proyectos | Dom 6 | 2 |
| SAR-03 Lista de verificación | Dom 6 | 3 |
| SAR-04 Detalle y evidencias | Lun 7 | 3 |
| SAR-05 Historial de evaluaciones | Lun 7 | 2 |
| SAR-06 Contenido: 5-1-2 completa y 5-1-4 | Dom 6 (5-1-2) y Lun 7 (5-1-4) | 3 |
| SAR-07 Pruebas E2E del flujo de evaluación | Mar 8 | 1 |
| SAR-08 Seguimiento, manual de usuario y ensamblaje | Cada día, cierre Mar 8 | 4 |
| **Total** | | **20** |

### Danny

| Tarea | Día planificado | Commits previstos |
|---|---|---|
| DAN-01 Motor de cálculo | Sáb 5 | 2 |
| DAN-02 Tablero de estado | Dom 6 | 3 |
| DAN-03 Brechas | Dom 6 | 1 |
| DAN-04 Comparación del historial | Lun 7 | 1 |
| DAN-05 Reportes | Lun 7 | 2 |
| DAN-06 Contenido: 5-3, 5-4, 5-6-1, 5-6-2 | Dom 6 y Lun 7 | 4 |
| DAN-07 Pruebas E2E, rendimiento y accesibilidad | Mar 8 | 2 |
| DAN-08 Informe de pruebas, portabilidad y cierre | Lun 7 (casos), Mar 8, acta Mié 9 | 5 |
| **Total** | | **20** |

### Dependencias principales

```
DOM-01 (subir la base) ─┬─> JEA-01, JEA-02, SAR-01, DAN-01   (arrancan a la vez)
DOM-02 (esquema+datos) ─┼─> JEA-02 (importar), SAR-02, SAR-03, DAN-02
DOM-03 (login)         ─┼─> DOM-04, DOM-05, protección de páginas
DAN-01 (cálculo)       ─┼─> SAR-03, SAR-05, DAN-02
JEA-02 (servicio)      ─┴─> JEA-03, JEA-04, SAR-03
```

Las firmas que unen el trabajo de distintas personas (contratos) están en la sección 8 de `CONTEXTO.md`. Si un contrato aún no está en `main`, cada persona programa contra su firma y lo conecta cuando se fusiona.

## 3. Calendario

| Día | Meta del día |
|---|---|
| Sábado 5 de diciembre | Base, login y contratos en `main` |
| Domingo 6 de diciembre | Primer despliegue; M1 a M4 navegables |
| Lunes 7 de diciembre | M1 a M7 completos y contenido cargado |
| Martes 8 de diciembre | Pruebas, documentos y versión `v1.0` a las 18:00 (congelamiento de código) |
| Miércoles 9 de diciembre | Acta firmada, ensayo, entrega y exposición |

Si hay atraso, el orden de prioridad es: primero M1 a M5 (sin ellos no se aprueba), luego M7 y después M6.

## 4. Recursos

### Humanos

Cuatro integrantes, cada uno con su propia cuenta de GitHub y su propio equipo (sección 1).

### Tecnológicos

| Recurso | Uso | Costo |
|---|---|---|
| Next.js 16, React 19, TypeScript, Tailwind CSS 4 | Aplicación web | Libre |
| Supabase (PostgreSQL, Auth, Storage) | Datos, acceso y archivos de evidencia | Plan gratuito |
| Vercel | Despliegue | Plan Hobby (gratuito) |
| GitHub y GitHub Actions | Repositorio, revisiones y CI | Gratuito |
| Vitest, Playwright y axe | Pruebas unitarias, de integración, E2E y de accesibilidad | Libre |
| Claude Code (IA) | Apoyo en código y documentación; su uso se declara en el informe | **POR VERIFICAR**: el plan de cada integrante |

### Información

- Guía del docente (Moodle).
- Catálogo de ISO y ISO Publicly Available Standards para las partes gratuitas de ISO/IEC 29110. Los PDF no se suben al repositorio.

## 5. Riesgos

La probabilidad y el impacto son la valoración inicial de la GP y se confirman en la reunión de revisión del plan.

| N.º | Riesgo | Probabilidad | Impacto | Mitigación |
|---|---|---|---|---|
| R1 | Plazo corto: cinco días entre el arranque y la entrega | Alta | Alto | Trabajo en paralelo con contratos acordados; prioridad M1 a M5; sincronización diaria de 15 minutos |
| R2 | Un integrante se atrasa y bloquea a otros (p. ej. DAN-01 bloquea SAR-03, SAR-05 y DAN-02) | Media | Alto | Programar contra las firmas del contrato; revisar dependencias en la sincronización diaria y reasignar si hace falta |
| R3 | El equipo es de 4 y la guía indica 3 | Media | Medio | Confirmarlo con el docente (**POR VERIFICAR**) |
| R4 | Supabase pausa un proyecto gratuito tras 7 días con poca actividad | Media | Alto | Mantener actividad en la base (tarea DOM-06) y revisar el despliegue antes de la entrega |
| R5 | Contenido de las normas sin verificar o redactado con IA sin fuente | Media | Alto | Paráfrasis propia con fuente citada; lo no comprobado se marca `POR VERIFICAR`; cada enlace se abre a mano y se anota la fecha |
| R6 | Las Server Actions aceptan como máximo 1 MB | Alta | Medio | Las evidencias se suben directo a Storage con URL firmada |
| R7 | Subir por error un PDF de una norma o un secreto a un repositorio público | Baja | Alto | Reglas en `CLAUDE.md` y `CONTEXTO.md`; revisión de cada pull request por la pareja |
| R8 | Conflictos en `package-lock.json` al agregar dependencias | Media | Bajo | Avisar al equipo antes de agregar una dependencia |

## 6. Control de versiones

- Repositorio único en GitHub: `domenicole/sistema-ISO-Gu-a-29110`.
- Cada integrante usa su propia cuenta y su propio equipo; nadie hace commits a nombre de otra persona.
- Una rama por tarea, con su identificador: `feat/SAR-03-lista-verificacion`.
- Commits pequeños, en español y con el identificador de la tarea: `feat(m4): marcar respuestas por ítem (SAR-03)`.
- Todo cambio entra a `main` por pull request, con el CI en verde y la revisión de la pareja.
- Se fusiona con «Create a merge commit»; nunca con *squash*, para conservar el historial individual.
- Cada integrante sincroniza seguido: `git pull` en `main` y fusión de `main` en su rama al empezar cada tarea.
- La versión entregable se marca con la etiqueta `v1.0` el martes 8 a las 18:00.
- El respaldo periódico del repositorio (GP.2) se documenta en `06-respaldo.md` (DOM-09).

## 7. Seguimiento y control

- Sincronización diaria de 15 minutos cada noche. La GP registra el acta en `03-actas/` y el reporte de avance en `04-reportes-avance.md`.
- El reporte de avance compara lo planificado en este documento con lo fusionado en `main` y registra las acciones correctivas (GP.3).
- Un cambio de alcance, fecha o responsable se registra como solicitud de cambio, con estado propuesta, evaluada y aceptada o rechazada (`05-solicitudes-cambio.md`).
- Una tarea está terminada cuando cumple la definición de terminado de la sección 10 de `CONTEXTO.md` y su casilla está marcada en `PLAN_TAREAS.md`.

## 8. Revisión y aprobación

| Versión | Fecha | Autor | Cambio |
|---|---|---|---|
| 0.1 | 2026-12-06 | Saray | Primera versión, a partir de `PLAN_TAREAS.md` y `CONTEXTO.md` |

Pendiente: el equipo revisa el plan al iniciar la implementación (IS.1) y lo registra en el acta de inicio (`03-actas/2026-12-05-inicio.md`), con los asistentes, la fecha y los acuerdos reales.
