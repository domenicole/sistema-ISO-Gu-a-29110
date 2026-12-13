# Manual de usuario

| Campo | Valor |
|---|---|
| Proyecto | ISO-Guía 29110 (Aseguramiento de la Calidad del Software, ESPE) |
| Documento | Manual de usuario (entregable 5) y guía de usuario (ISO/IEC 29110, actividad IS.6) |
| Responsable | Saray (GP) |
| Versión descrita | `main` en `79dede8` (12 de diciembre de 2026), con el contenido de SAR-06 |

## 1. Qué es ISO-Guía 29110

ISO-Guía 29110 es una aplicación web para entidades muy pequeñas (VSE) que quieren aplicar la familia de normas ISO/IEC 29110. Sirve para:

- consultar cada parte de la familia como un libro, con una ficha por norma (M1 y M2);
- llegar al documento oficial de cada norma, sabiendo si es gratuito o de pago (M3);
- evaluar una organización ítem por ítem con listas de verificación y evidencias (M4);
- ver el porcentaje de cumplimiento, el estado de aplicación, las brechas y el historial (M5);
- descargar el resultado en PDF o en hoja de cálculo (M6);
- administrar el contenido y las cuentas (M7).

## 2. Roles

No hay registro público: el administrador crea las cuentas y asigna un rol.

| Puede… | Administrador | Evaluador | Consultor |
|---|:-:|:-:|:-:|
| Ver la biblioteca, las fichas, el tablero y los reportes | Sí | Sí | Sí |
| Registrar organizaciones, evaluar y adjuntar evidencias | Sí | Sí | No |
| Administrar normas, apartados e ítems | Sí | No | No |
| Administrar cuentas | Sí | No | No |

Si alguien abre una página que su rol no permite, el sistema muestra «No tienes permiso» y un botón para volver al inicio.

![Página «No tienes permiso» que ve un consultor al abrir la administración de contenido](capturas/17-sin-permiso.png)

## 3. Entrar y salir

1. Abre la dirección del sistema. Sin sesión, siempre llegas a la pantalla de acceso.
2. Escribe tu correo y tu contraseña, y pulsa **Iniciar sesión**.
3. Para salir, pulsa **Cerrar sesión**, arriba a la derecha.

![Pantalla de acceso con los campos Correo y Contraseña](capturas/01-acceso.png)

La cuenta de prueba del docente se entrega por Moodle; su contraseña no se escribe en el repositorio.

Al entrar ves la página de inicio. El menú de la izquierda lleva a cada módulo; sus opciones dependen de tu rol. Arriba a la derecha aparecen tu nombre y tu rol.

![Página de inicio del evaluador con el menú General y Evaluación](capturas/02-inicio.png)

En el celular el menú se abre con el botón **Menú** de la cabecera, y las páginas se acomodan a una columna.

![Ficha de una norma en la pantalla de un celular](capturas/21-ficha-celular.png)

## 4. Consultar la biblioteca (M1)

**Biblioteca** presenta cada familia de normas como un libro: un índice general y un capítulo por tipo de documento (visión general, perfiles, evaluación y certificación, y guías). Cada tarjeta muestra el código, el título, el propósito, la edición y los perfiles.

![Biblioteca con el índice general y el capítulo de visión general](capturas/03-biblioteca.png)

**Buscar.** Escribe una palabra en «Buscar por palabra clave» y pulsa **Buscar**. Busca en el código, el título, el propósito, la introducción y los ítems, sin distinguir tildes ni mayúsculas.

![Resultados de buscar «riesgos» en la biblioteca](capturas/04-buscador.png)

**Mapa de la familia.** Muestra las partes agrupadas por capítulo; las líneas unen las normas vinculadas y cada recuadro abre su ficha. Debajo está el mismo mapa como lista, para leerlo con teclado o con lector de pantalla.

![Mapa de la familia con sus capítulos](capturas/05-mapa.png)

La familia «DEMO · Familia de ejemplo» que aparece en las capturas es un dato de prueba de la base local, no una norma real.

## 5. Ficha de una norma y acceso al documento (M2 y M3)

Al pulsar una norma se abre su ficha:

- **Propósito** e **Introducción**, redactados por el equipo con sus fuentes.
- **Ficha técnica**: código, edición, audiencia, perfiles y normas vinculadas, que abren su propia ficha.
- **Contenido principal** y **Fuentes consultadas**, en formato APA 7.
- **Apartados de la lista de verificación**, con el número de ítems de cada uno.

![Ficha de ISO/IEC 29110-5-1-1 con el botón de acceso y la ficha técnica](capturas/06-ficha.png)

**Descargar o consultar norma** abre el documento oficial en otra pestaña. Debajo del botón se indica el tipo de acceso:

| Etiqueta | Qué significa |
|---|---|
| Gratuito | ISO ofrece el documento sin costo; el enlace lleva a él |
| De pago | El enlace lleva a la ficha de la norma en el catálogo de ISO, donde se compra |
| Institucional | El enlace lleva a la copia que adquirió la universidad |

El sistema no guarda ni redistribuye copias de las normas. Junto al tipo de acceso se muestra la fecha en que el equipo comprobó el enlace.

## 6. Evaluar una organización (M4)

Lo hacen el **evaluador** y el **administrador**.

### 6.1 Registrar la organización

1. Abre **Organizaciones**.
2. En «Nueva organización», escribe el nombre, el número de personas (hasta 25 se considera VSE) y el perfil objetivo (elige uno sugerido o escribe otro).
3. Pulsa **Registrar organización**.

![Formulario de nueva organización lleno](capturas/08-organizacion-nueva.png)

4. En «Organización activa», elígela y pulsa **Usar como activa**. Es la organización que se evalúa al pulsar **Evaluar** en una ficha. En la tabla aparece marcada como «Activa».

![Organización registrada y marcada como activa](capturas/09-organizacion-activa.png)

La organización «VSE de ejemplo (ficticia)» de las capturas no existe; se creó solo para este manual, con las mismas respuestas del reporte de ejemplo de `docs/entregables/`.

### 6.2 Responder la lista de verificación

1. Abre la ficha de la norma y pulsa **Evaluar**. Si no elegiste una organización activa, el sistema te pide elegirla y luego sigue a la lista.
2. La lista está organizada por proceso, actividad y tarea. Cada ítem muestra su enunciado, la evidencia esperada y el rol responsable.
3. Pulsa una de las cuatro respuestas: **Cumple**, **Cumple parcialmente**, **No cumple** o **No aplica**. Se guarda en el momento, sin otro botón. Desde la ficha, marcar un ítem toma dos clics.

Arriba se actualizan el porcentaje de cumplimiento, el estado de aplicación y cuántos ítems llevas respondidos. Si marcaste «Cumple» sin adjuntar evidencia, el ítem muestra un aviso.

![Lista de verificación de 29110-5-1-1 con el porcentaje, el estado y las respuestas marcadas](capturas/10-lista-verificacion.png)

Si vuelves a pulsar **Evaluar** en la misma norma, el sistema abre la evaluación que está en curso en lugar de crear otra.

### 6.3 Detalle y evidencias de un ítem

Abre «Detalle y evidencias de…» debajo del ítem:

- **Responsable**, **Fecha** y **Observación**. Pulsa **Guardar detalle**.
- **Acción de mejora**: aparece cuando el ítem es una brecha (No cumple o Cumple parcialmente) e indica cómo se va a cerrar.

![Detalle de GP.3.1 con responsable, fecha, observación y acción de mejora](capturas/11-detalle-respuesta.png)

En **Evidencias** puedes:

- subir un archivo de hasta 5 MB (PDF, PNG, JPG, WEBP, TXT, CSV, DOCX, XLSX o PPTX) con **Subir archivo**;
- agregar un enlace con **Agregar enlace**;
- quitar una evidencia con **Quitar**.

El número entre paréntesis del título indica cuántas evidencias tiene el ítem.

![Evidencia de tipo enlace agregada a GP.1.1](capturas/12-evidencias.png)

### 6.4 Cerrar la evaluación

Al terminar, pulsa **Cerrar evaluación** al final de la lista y confirma. La evaluación queda de solo lectura con su porcentaje y su estado; ya no se pueden cambiar sus respuestas ni sus evidencias. Los ítems sin responder siguen contando en el total.

![Evaluación cerrada, de solo lectura, con la etiqueta «Cerrada»](capturas/13-evaluacion-cerrada.png)

Para volver a evaluar la misma norma más adelante, abre la evaluación cerrada y, en «Siguiente evaluación», pulsa **Nueva evaluación desde esta**. Copia las respuestas con su detalle, para registrar solo lo que cambió; las evidencias no se copian.

## 7. Cómo se calcula el estado

Cumplimiento (%) = (C + 0,5 × P) / (T − NA) × 100

C son los ítems que cumplen, P los que cumplen parcialmente, T el total de ítems de la norma y NA los que no aplican. Los ítems sin responder cuentan en T.

| Cumplimiento | Estado |
|---|---|
| Sin ítems evaluados | No iniciado |
| Hasta 39 % | En inicio |
| 40 % a 79 % | En progreso |
| 80 % a 99 % | Casi conforme |
| 100 % | Conforme |

El porcentaje se clasifica sin redondear. Si todos los ítems son «No aplica», el resultado es 0 % y «No iniciado», con el aviso «Sin ítems aplicables».

## 8. Tablero de estado (M5)

**Tablero de estado** lista las organizaciones con su cumplimiento global. Al pulsar una se abre su detalle.

![Tablero de estado con la lista de organizaciones](capturas/14-tablero.png)

El detalle de una organización muestra:

- **Indicadores**: cumplimiento global, normas evaluadas, ítems sin responder y brechas sin acción de mejora. El global suma C, P, T y NA de la última evaluación de cada norma.
- **Estado por norma**: un gráfico de barras y, debajo, una tabla con los mismos datos.
- **Avance por proceso**: la misma fórmula sobre los ítems de cada proceso.
- **Evolución entre evaluaciones**: cada evaluación de una norma, con la diferencia en puntos porcentuales («pp») respecto a la anterior.
- **Brechas pendientes**: los ítems «No cumple» y «Cumple parcialmente», con su responsable y su acción de mejora. Se filtran por norma, proceso y respuesta, o solo las que no tienen acción de mejora.

![Indicadores y gráfico del estado por norma de la organización de ejemplo](capturas/15-tablero-organizacion.png)

![Detalle completo de la organización: tabla por norma, avance por proceso, evolución y brechas](capturas/16-tablero-completo.png)

## 9. Reportes (M6)

En la tabla «Estado por norma» del tablero, la columna **Reporte** tiene los enlaces **PDF** y **XLSX** de la última evaluación de cada norma. Cada reporte lleva la fecha de la evaluación, el evaluador, el porcentaje, el estado, las respuestas y las brechas. Hay un ejemplo de cada formato en [`docs/entregables/`](../entregables/README.md).

## 10. Administración (M7)

Solo la ve el **administrador**, en la sección «Administración» del menú.

### 10.1 Contenido

**Contenido** lista las familias y sus normas con el número de apartados e ítems. Desde aquí se crean familias y normas nuevas: otra familia, como ISO 9001, se registra sin cambiar el código.

![Lista de normas en la administración de contenido](capturas/18-admin-contenido.png)

**Editar** abre los datos de la norma (identificación, ficha, acceso al documento y normas vinculadas) y, debajo, sus apartados e ítems, que se agregan, editan, reordenan o eliminan. Un ítem que ya tiene respuestas en una evaluación no se elimina: la base lo impide y el sistema lo avisa.

![Edición de la norma ISO/IEC 29110-5-1-1](capturas/19-admin-norma.png)

### 10.2 Usuarios

**Usuarios** crea cuentas con nombre, correo, contraseña inicial (mínimo 8 caracteres) y rol. En «Cuentas registradas» se cambia el rol de cada cuenta con **Guardar** y se le quita o devuelve el acceso con **Desactivar** o **Activar**.

![Administración de usuarios con el formulario de nueva cuenta y las cuentas registradas](capturas/20-admin-usuarios.png)

Entrega la contraseña inicial a la persona por un medio privado.

## 11. Problemas frecuentes

| Problema | Qué hacer |
|---|---|
| Vuelvo siempre a la pantalla de acceso | La sesión venció o la cuenta está desactivada. Entra otra vez o pide al administrador que la active |
| «No tienes permiso» | Tu rol no permite esa página. Pide el rol adecuado al administrador |
| No veo los botones de respuesta | Entraste como consultor, o la evaluación está cerrada |
| «Evaluar» me lleva a Organizaciones | No hay organización activa. Elígela y pulsa **Usar y evaluar** |
| No se sube un archivo | Revisa que pese hasta 5 MB y que su tipo esté en la lista permitida |

## 12. Sobre las capturas

Las capturas de este manual se tomaron el 12 de diciembre de 2026 con cuentas de prueba, una para cada rol. La organización evaluada es ficticia y sus respuestas son de ejemplo. Lo que veas puede cambiar un poco según tu rol y el contenido cargado en el sistema.
