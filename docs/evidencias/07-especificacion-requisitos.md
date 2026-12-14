# Especificación de requisitos · ISO-Guía 29110

| Campo | Valor |
|---|---|
| Producto de trabajo | Especificación de requisitos (ISO/IEC 29110, Perfil Básico, actividad IS.2) |
| Versión | 0.4 (verificada por el equipo y validada por el cliente) |
| Fecha | 14 de diciembre de 2026 |
| Elaboró | Jeancarlo (AN, análisis) |
| Base | Guía del docente (Moodle; no se sube al repositorio) y su resumen en [`docs/CONTEXTO.md`](../CONTEXTO.md), secciones 4 a 9 |

Este documento fija qué debe hacer el sistema y cómo se comprueba cada requisito. La relación de cada requisito con el diseño, el código y las pruebas está en [`09-matriz-trazabilidad.md`](09-matriz-trazabilidad.md); los casos de prueba, en [`10-casos-prueba.md`](10-casos-prueba.md).

## 1. Propósito y alcance

ISO-Guía 29110 es una aplicación web para pequeñas organizaciones de software (VSE, *very small entities*) que quieren conocer y aplicar la familia ISO/IEC 29110. El sistema:

1. Presenta las 14 partes de la familia como un libro digital, con una ficha propia de cada parte.
2. Da acceso al documento oficial de cada parte sin copiarlo: enlaza al sitio oficial o a una copia institucional autorizada e indica si es gratuito o de pago.
3. Permite autoevaluar una organización con una lista de verificación por parte.
4. Muestra el estado de aplicación en un tablero, con brechas, historial y reportes descargables.

Queda fuera del alcance: certificar organizaciones, almacenar o distribuir el texto de las normas, y el registro público de cuentas.

## 2. Usuarios y roles

No hay registro público: las cuentas las crea el administrador. Todas las páginas, salvo `/login`, exigen sesión.

| Rol | Quién lo usa | Puede |
|---|---|---|
| Administrador | Responsable del sistema en la organización | Todo lo del evaluador; además administra familias, normas, apartados, ítems y cuentas |
| Evaluador | Persona que hace la autoevaluación | Todo lo que consulta el consultor; además registra organizaciones, evalúa y adjunta evidencias |
| Consultor | Dirección o personas que solo revisan resultados | Consultar biblioteca, fichas, organizaciones, evaluaciones con sus evidencias, historial, tablero y reportes, sin modificar nada |

Los permisos se comprueban en el servidor y en la base de datos (políticas RLS), no solo ocultando botones.

## 3. Requisitos funcionales

### 3.1 Módulos

M1 a M5 son indispensables para aprobar; M6 y M7 completan la nota máxima.

| Módulo | Mínimo exigido | Requisitos |
|---|---|---|
| M1 Biblioteca | Índice general, navegación por capítulos, buscador por palabra clave, mapa de la familia | RF-01, RF-03 |
| M2 Ficha | Código, título, edición, propósito, introducción, audiencia, perfiles, contenido principal, normas vinculadas | RF-02 |
| M3 Acceso | Botón «Descargar o consultar norma» con enlace oficial o copia institucional autorizada | RF-04 |
| M4 Lista de verificación | Cumple, Cumple parcialmente, No cumple y No aplica; evidencias, responsables, fechas y observaciones | RF-05 a RF-08 |
| M5 Tablero | Porcentaje, estado, gráficos de avance y brechas pendientes | RF-09 a RF-12, RF-14 |
| M6 Reportes | Estado de cada norma en PDF o XLSX, con fecha y responsable | RF-13 |
| M7 Administración | Altas, cambios y bajas de normas, apartados e ítems; roles administrador, evaluador y consultor | RF-15 |

### 3.2 Detalle

| ID | Requisito | Prioridad | Criterio de aceptación |
|---|---|---|---|
| RF-01 | Listar todas las partes agrupadas por tipo (visión general, perfiles, evaluación y certificación, guías), con navegación por capítulos y un buscador por palabra clave | Alta | Las 14 partes aparecen en sus 4 grupos y cada una abre su ficha. El índice general enlaza a cada capítulo (uno por tipo) y cada capítulo lista sus partes. La búsqueda revisa título, propósito, introducción e ítems, no distingue tildes ni mayúsculas, y si no hay resultados lo indica y permite volver al índice |
| RF-02 | Mostrar la ficha de cada parte con todos los campos de M2, una introducción propia y las fuentes consultadas | Alta | Ningún campo de M2 falta. La introducción es una paráfrasis propia de al menos dos párrafos y cita al menos una fuente. Cada parte tiene al menos 5 ítems; la 5-1-2, todas las tareas de la norma |
| RF-03 | Mostrar un mapa gráfico de la familia, navegable hacia cada ficha | Media | El mapa se genera desde los datos (sin nombres fijos), muestra los grupos y las normas vinculadas, cada nodo abre su ficha, se opera con teclado y tiene una alternativa en texto |
| RF-04 | Ofrecer el botón «Descargar o consultar norma» hacia el documento oficial | Alta | Si la norma tiene enlace oficial, el botón lo abre en otra pestaña e indica si el acceso es gratuito, de pago o institucional y, cuando está registrada, la fecha en que se verificó el enlace. Si no tiene enlace oficial, la ficha muestra «Por verificar» en lugar del botón |
| RF-05 | Registrar organizaciones o proyectos con nombre, tamaño del equipo y perfil objetivo | Alta | El evaluador registra, edita y elige la organización activa; el consultor no puede registrar |
| RF-06 | Generar la lista de verificación de cada parte, organizada por proceso, actividad y tarea | Alta | Al pulsar «Evaluar» en una ficha se abre la evaluación sin cerrar de esa norma y de la organización activa o, si no hay una, se crea, con los ítems agrupados por proceso y actividad. Sin organización activa, el sistema pide elegirla |
| RF-07 | Marcar cada ítem como C (cumple), P (cumple parcialmente), NC (no cumple) o NA (no aplica) | Alta | Los cuatro valores se guardan al elegirlos y siguen marcados al recargar |
| RF-08 | Registrar por ítem evidencias (archivo o enlace), observaciones, responsable y fecha | Media | Se guardan los datos válidos. Se rechazan archivos de más de 5 MB o de un tipo distinto de PDF, PNG, JPG, WEBP, TXT, CSV, DOCX, XLSX y PPTX. Un ítem «Cumple» sin evidencia muestra un aviso |
| RF-09 | Calcular el porcentaje de cumplimiento por norma, por proceso y por organización | Alta | Se aplica la fórmula de la sección 6 con dos decimales; la organización suma C, P, T y NA de la última evaluación de cada norma, sin promediar porcentajes |
| RF-10 | Asignar el estado de aplicación según la tabla de rangos | Alta | El estado sale del porcentaje sin redondear, según la tabla de la sección 6 |
| RF-11 | Mostrar un tablero con indicadores y gráficos | Alta | El tablero muestra el cumplimiento global de cada organización y, en su detalle, el estado por norma, el avance por proceso y un gráfico con los mismos valores |
| RF-12 | Listar las brechas (respuestas NC y P) con su acción de mejora | Media | Las brechas se filtran por norma, proceso y valor, y se señalan las que no tienen acción de mejora |
| RF-13 | Exportar el estado de una evaluación a PDF y a hoja de cálculo | Media | Ambos archivos incluyen la fecha y el responsable, muestran bien tildes y «ñ», y la hoja de cálculo no contiene fórmulas |
| RF-14 | Guardar el historial de evaluaciones para comparar el avance | Media | Una evaluación cerrada queda de solo lectura y el historial muestra el porcentaje y el estado guardados al cerrarla, aunque después cambie la lista. El tablero y los reportes calculan con sus respuestas y los ítems actuales de la norma. La siguiente evaluación puede partir de sus respuestas, y el tablero muestra la diferencia en puntos porcentuales |
| RF-15 | Administrar familias, normas, apartados, ítems y usuarios con control por rol | Media | Solo el administrador entra a la administración. No se puede eliminar una norma, apartado o ítem que ya tenga respuestas. Siempre queda al menos un administrador activo |

## 4. Requisitos no funcionales

| ID | Atributo | Criterio de aceptación |
|---|---|---|
| RNF-01 | Usabilidad | Con una organización activa, desde la ficha se marca un ítem en 2 clics como máximo |
| RNF-02 | Persistencia | Las respuestas y las evaluaciones se conservan al cerrar y volver a abrir el sistema |
| RNF-03 | Seguridad | Acceso con usuario y contraseña cifrada; los roles limitan la edición y la consulta en el servidor y en la base |
| RNF-04 | Rendimiento | La ficha y la lista de verificación cargan en menos de 2 s. Se mide con Playwright (Chromium) contra la compilación de producción y la base local, en la segunda visita, desde que se pide la página hasta que se ve su título (CP-24). En la nube no se ha medido |
| RNF-05 | Mantenibilidad | Código en Git, README con la instalación, comentarios en los módulos principales, lint y tipos sin errores |
| RNF-06 | Portabilidad | Otra persona instala el sistema en su equipo siguiendo solo el manual técnico |
| RNF-07 | Accesibilidad | Contraste legible en modo claro y oscuro, textos alternativos y uso completo con teclado; cero violaciones WCAG 2 A y AA en la revisión automática |

## 5. Restricciones

| ID | Restricción | Cómo se cumple |
|---|---|---|
| RS-01 | **Extensibilidad.** Otras familias (por ejemplo ISO 9001 o ISO/IEC 25010) se registran desde la administración, sin cambiar código | Ninguna regla depende de «29110»: los grupos de la biblioteca salen del tipo de cada norma, y el tipo y el perfil objetivo son texto libre |
| RS-02 | **Derechos de autor.** El sistema no almacena ni distribuye el texto de las normas | Las fichas son paráfrasis propias con fuentes citadas; el acceso al documento es un enlace al sitio oficial o a una copia institucional autorizada; el repositorio no contiene PDF de normas |
| RS-03 | **Arquitectura en tres capas**: presentación, negocio y datos | ESLint impide que la presentación acceda a la base o que el dominio dependa del framework |
| RS-04 | **Tecnología y costo**: herramientas gratuitas o con plan gratuito | Next.js, Supabase (plan gratuito), Vercel (plan Hobby) y GitHub Actions |
| RS-05 | **Idioma**: interfaz y documentación en español | — |

## 6. Reglas de cálculo

```
Cumplimiento (%) = (C + 0,5 × P) / (T − NA) × 100
```

C = ítems que cumplen, P = cumplen parcialmente, T = total de ítems de la norma, NA = no aplican. Los ítems sin responder siguen contando en T.

| Cumplimiento | Estado |
|---|---|
| Sin ítems evaluados | No iniciado |
| Hasta 39 % | En inicio |
| 40 % a 79 % | En progreso |
| 80 % a 99 % | Casi conforme |
| 100 % | Conforme |

Decisiones del equipo para los casos que la guía no define:

1. Se clasifica con el valor sin redondear: 39,5 % es «En inicio» y 99,6 % es «Casi conforme».
2. Hay respuestas pero el resultado es 0 %: «En inicio».
3. Todos los ítems son NA (T − NA = 0): 0 %, «No iniciado», con el aviso «Sin ítems aplicables».
4. El estado sigue al porcentaje. Si hay ítems «Cumple» sin evidencia, se muestra una advertencia.
5. Por proceso se aplica la misma fórmula a sus ítems. Por organización se suman C, P, T y NA de la última evaluación de cada norma.

Las decisiones 2, 3 y 4 están **POR VERIFICAR** con el docente (sección 14 de `CONTEXTO.md`).

## 7. Supuestos y dependencias

- El contenido de las fichas se redacta a partir de fuentes públicas: catálogo de ISO e IEC, vistas previas oficiales e ISO Publicly Available Standards (cerrado en diciembre de 2026; ver SC-03 en las [solicitudes de cambio](05-solicitudes-cambio.md)). Lo que no se pudo comprobar se marca `POR VERIFICAR`.
- El sistema depende de Supabase (base de datos, autenticación y archivos) y de Vercel. En el plan gratuito, Supabase pausa un proyecto tras 7 días con poca actividad; por eso hay una consulta diaria programada.
- Un cambio en `content/` no llega a producción hasta que se importa en la base de la nube.

## 8. Verificación por el equipo (IS.2)

Verifican Doménica, pareja de revisión de Jeancarlo según el acuerdo A2 del [acta de inicio](03-actas/2026-12-05-inicio.md), y Saray. El autor no se verifica a sí mismo, y Danny no verifica porque valida como cliente (sección 9).

| N.º | Comprobación |
|---|---|
| V1 | Cada requisito es **completo**: dice qué hace el sistema y para quién |
| V2 | Cada requisito es **no ambiguo**: no admite dos lecturas |
| V3 | Cada requisito es **verificable**: su criterio de aceptación se puede comprobar con una prueba o una revisión |
| V4 | Los requisitos son **consistentes**: ninguno contradice a otro ni a las reglas de cálculo de la sección 6 |
| V5 | Cada requisito es **trazable**: tiene al menos un caso en [`10-casos-prueba.md`](10-casos-prueba.md) y una fila en la [matriz de trazabilidad](09-matriz-trazabilidad.md) |
| V6 | Están M1 a M7 (sección 3.1) y las restricciones RS-01 y RS-02 (sección 5) |

## 9. Validación por el cliente (IS.2)

**Cliente simulado.** El proyecto es académico y no tiene un cliente externo: Danny Ayuquina actúa como cliente (CL) según el acuerdo A6 del acta de inicio. El rol es simulado; la revisión se registra con su fecha real. Que el docente acepte un cliente simulado está POR VERIFICAR (sección 14 de [`CONTEXTO.md`](../CONTEXTO.md)).

El cliente responde estas preguntas:

| N.º | Pregunta |
|---|---|
| C1 | ¿Los módulos y requisitos cubren lo que una VSE necesita para conocer la familia ISO/IEC 29110 y autoevaluarse? |
| C2 | ¿Aceptaría el sistema si cumple estos criterios de aceptación? |
| C3 | ¿Las prioridades Alta y Media están bien asignadas dentro de lo que exige la guía (M1 a M5 obligatorios)? |
| C4 | ¿Falta algo, o sobra algo, para aceptar la especificación? |

## Procedimiento de las secciones 8 y 9

1. La revisión se hace en un *pull request*. Cada persona revisa **el archivo completo** (secciones 1 a 7), no solo lo que cambia en el PR.
2. Doménica y Saray aprueban («Approve») o comentan indicando la comprobación que no se cumple, por ejemplo «V2 en RF-08: …».
3. Danny aprueba si la especificación responde a lo que necesita, o pide cambios («Request changes») indicando la pregunta. Cada cambio que pida se registra como [solicitud de cambio](05-solicitudes-cambio.md) antes de aplicarlo.
4. El PR **no se fusiona** hasta tener las tres aprobaciones. Después, el autor completa las tablas con la fecha y el resultado de cada aprobación y el número del PR como evidencia.

| Revisor | Rol en la revisión | Fecha | Resultado | Observaciones | Evidencia |
|---|---|---|---|---|---|
| Doménica | Verificación (LT, DIS) | 2026-12-14 | V4, V5 y V6 cumplen; V1, V2 y V3 con observaciones | V1, RF-15: no menciona las familias, aunque la sección 2 y RS-01 dependen de administrarlas. V2, RF-04: «enlace verificado» no dice si basta el enlace o exige fecha; hoy el botón sale aunque no haya fecha. V2, RF-06: «se crea la evaluación»; si ya hay una abierta, se reutiliza. V2, RF-14 (con RF-11 y RF-13): no dice si tablero y reportes de una evaluación cerrada usan el valor guardado; hoy lo recalculan. V2, sección 2: «Consultar todo» es ambiguo, y al consultor le faltan organizaciones, listas y evidencias, que sí puede ver. V3, RNF-04: falta decir dónde y en qué condiciones se miden los 2 s. V3, RNF-01: falta la condición «con organización activa». V3, RF-01: la navegación por capítulos no tiene criterio de aceptación. V3, RF-08: falta listar los tipos de archivo permitidos | PR #37 |
| Saray | Verificación (GP) | 2026-12-14 | V1 a V6 cumplen | No bloquean: en RF-08 no se listan los tipos de archivo permitidos; en RNF-04 no se indica el entorno de medición | PR #37 |
| Danny | Validación (CL) | 2026-12-14 | Acepta: C1 sí, C2 sí, C3 sí con observación, C4 no falta ni sobra nada | C3: RF-03, RF-08 y RF-12 figuran como «Media» aunque son parte del mínimo de los módulos obligatorios (M1, M4 y M5) | PR #37 |

## 10. Historial de versiones

| Versión | Fecha | Autor | Cambio |
|---|---|---|---|
| 0.1 | 2026-12-08 | Jeancarlo | Primera versión, a partir de la guía del docente y de `CONTEXTO.md` |
| 0.2 | 2026-12-13 | Jeancarlo | Cliente definido en el acta de inicio (A6); la validación sigue pendiente |
| 0.3 | 2026-12-13 | Jeancarlo | Listas de comprobación y procedimiento de verificación y validación; cliente simulado declarado |
| 0.4 | 2026-12-14 | Jeancarlo | Resultado de la verificación (Doménica y Saray) y de la validación del cliente (Danny). Atendidas las observaciones de la verificación en la sección 2, RF-01, RF-04, RF-06, RF-08, RF-14, RF-15, RNF-01 y RNF-04. La observación C3 del cliente no cambia las prioridades, que vienen de `CONTEXTO.md` |
