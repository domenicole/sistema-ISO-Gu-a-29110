# Modelo de datos

| Campo | Valor |
|---|---|
| Proyecto | ISO-Guía 29110 (Aseguramiento de la Calidad del Software, ESPE) |
| Producto de trabajo | Diseño de la base de datos y diagrama E-R (IS.3) |
| Responsable | Doménica (DIS y LT) |
| Fuente | `supabase/migrations/` (6 archivos) y `docs/CONTEXTO.md`, sección 6 |
| Estado del documento | Revisado por la pareja (Jeancarlo) el 13 de diciembre de 2026; correcciones aplicadas, falta su conformidad (`docs/evidencias/08-diseno-software.md`, sección 3) |

> **Uso de IA.** Este borrador lo redactó Claude Code (IA) a partir de las migraciones del repositorio. Cada tabla, columna y regla de este documento sale de un archivo SQL. Lo que no pudo comprobarse lleva la marca `POR VERIFICAR`. Debe revisarlo una persona del equipo antes de entregarlo.

## 1. Alcance

La base de datos es PostgreSQL 17 (Supabase). Guarda tres cosas:

1. **El contenido de las normas**: familias, normas, apartados e ítems.
2. **Las cuentas del sistema**: perfil, rol y estado de cada persona.
3. **Las evaluaciones**: organizaciones, evaluaciones, respuestas a cada ítem y evidencias.

Las contraseñas no están en este modelo: las guarda Supabase Auth, cifradas, en su propia tabla `auth.users`.

Los nombres de tablas y columnas van en español y en `snake_case`. Todas las tablas tienen una clave primaria `id` de tipo `uuid`.

## 2. Diagrama entidad-relación

![Figura 4. Diagrama entidad-relación](figuras/modelo-er.png)

*Figura 4. Diagrama entidad-relación. Por legibilidad se muestran las claves y una columna descriptiva por tabla; el diccionario de datos (sección 3) lista todas las columnas. PK: clave primaria. FK: clave foránea. UK: valor único. Fuente: `supabase/migrations/20261205190000_esquema_inicial.sql`. El código fuente de la figura está en `figuras/modelo-er.mmd` (Mermaid 11).*

### 2.1 Cómo leer el diagrama

| Relación | Cardinalidad | Al borrar la fila de origen | Sentido |
|---|---|---|---|
| `auth.users` → `usuarios` | 1 a 1 | Se borra el perfil | Cada cuenta de Auth tiene un perfil con nombre, correo, rol y estado |
| `familias` → `normas` | 1 a muchas | **No se puede** borrar una familia con normas | Una familia agrupa normas (la 29110 es una familia) |
| `normas` → `apartados` | 1 a muchas | Se borran sus apartados | Una norma se divide en apartados |
| `apartados` → `items` | 1 a muchas | Se borran sus ítems | Un apartado contiene los ítems que se verifican |
| `usuarios` → `organizaciones` | 0..1 a muchas (`creado_por`) | **No se puede** borrar una cuenta que registró organizaciones | Quién registró la organización |
| `usuarios` → `evaluaciones` | 0..1 a muchas (`evaluador_id`) | **No se puede** borrar una cuenta que evaluó | Quién realizó la evaluación |
| `organizaciones` → `evaluaciones` | 1 a muchas | **No se puede** borrar una organización evaluada | Una organización se evalúa muchas veces |
| `normas` → `evaluaciones` | 1 a muchas | **No se puede** borrar una norma evaluada | Cada evaluación es de una sola norma |
| `evaluaciones` → `respuestas` | 1 a muchas | Se borran sus respuestas | Una evaluación reúne una respuesta por cada ítem contestado |
| `items` → `respuestas` | 1 a muchas | **No se puede** borrar un ítem con respuestas | Un ítem se responde en muchas evaluaciones |
| `respuestas` → `evidencias` | 1 a muchas | Se borran sus evidencias | Una respuesta se respalda con archivos o enlaces |

Las dos claves hacia `usuarios` usan el comportamiento por defecto (`NO ACTION`); las demás que impiden borrar son `ON DELETE RESTRICT`. El efecto es el mismo.

Una fila de `respuestas` solo existe si la persona contestó ese ítem: un ítem sin responder no tiene fila, pero sigue contando en el total de la norma (CONTEXTO, sección 5).

## 3. Diccionario de datos

Convenciones: **PK** clave primaria, **FK** clave foránea, **UQ** valor único, **NN** no admite nulo. Un valor por defecto se escribe como «por defecto …».

### 3.1 `familias`

Agrupa normas. Una familia nueva se registra desde administración, sin cambiar código.

| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `id` | uuid | PK, por defecto `gen_random_uuid()` | Identificador |
| `codigo` | text | NN, UQ | Código de la familia |
| `nombre` | text | NN | Nombre visible |
| `descripcion` | text | NN, por defecto `''` | Descripción breve |

### 3.2 `normas`

Cada parte de una familia. Es la ficha que se muestra en la biblioteca.

| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `id` | uuid | PK, por defecto `gen_random_uuid()` | Identificador |
| `familia_id` | uuid | NN, FK → `familias.id` (restringe el borrado), con índice | Familia a la que pertenece |
| `codigo` | text | NN, UQ | Código oficial (por ejemplo `ISO/IEC 29110-1-1`) |
| `slug` | text | NN, UQ, formato `^[a-z0-9]+(-[a-z0-9]+)*$` | Identificador de la URL (`/normas/<slug>`) |
| `titulo` | text | NN | Título |
| `edicion` | text | NN, por defecto `''` | Edición o año |
| `tipo` | text | NN | Grupo de la biblioteca. Texto libre, para admitir otras familias |
| `proposito` | text | NN, por defecto `''` | Propósito |
| `introduccion` | text | NN, por defecto `''` | Introducción propia del equipo |
| `audiencia` | text | NN, por defecto `''` | A quién se dirige |
| `perfiles` | text[] | NN, por defecto `{}` | Perfiles a los que aplica |
| `contenido_principal` | text[] | NN, por defecto `{}` | Contenido principal de la norma |
| `normas_vinculadas` | text[] | NN, por defecto `{}` | `slug` de las normas relacionadas (alimenta el mapa) |
| `fuentes` | jsonb | NN, por defecto `[]`, debe ser un arreglo | Fuentes consultadas: cada una con `cita` y, si hay, `url` |
| `enlace_oficial` | text | Opcional, debe empezar por `http://` o `https://` | Dirección del documento oficial |
| `tipo_acceso` | text | Opcional, `gratuito`, `pago` o `institucional` | Cómo se obtiene el documento |
| `enlace_verificado_el` | date | Opcional | Fecha en que se comprobó el enlace |
| `orden` | integer | NN, por defecto 0 | Orden de lectura |

### 3.3 `apartados`

Agrupación de ítems por proceso y actividad dentro de una norma.

| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `id` | uuid | PK, por defecto `gen_random_uuid()` | Identificador |
| `norma_id` | uuid | NN, FK → `normas.id` (borrado en cascada) | Norma a la que pertenece |
| `codigo` | text | NN, UQ junto con `norma_id` | Código del apartado dentro de la norma |
| `nombre` | text | NN | Nombre visible |
| `proceso` | text | NN, por defecto `''` | Proceso al que corresponde |
| `actividad` | text | NN, por defecto `''` | Actividad a la que corresponde |
| `orden` | integer | NN, por defecto 0 | Orden dentro de la norma |

### 3.4 `items`

Cada punto que se verifica en la lista de verificación.

| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `id` | uuid | PK, por defecto `gen_random_uuid()` | Identificador |
| `apartado_id` | uuid | NN, FK → `apartados.id` (borrado en cascada) | Apartado al que pertenece |
| `codigo` | text | NN, UQ junto con `apartado_id` | Código del ítem dentro del apartado |
| `enunciado` | text | NN | Lo que se verifica |
| `producto_esperado` | text | NN, por defecto `''` | Producto de trabajo que lo respalda |
| `rol_responsable` | text | NN, por defecto `''` | Rol que lo cumple |
| `orden` | integer | NN, por defecto 0 | Orden dentro del apartado |

### 3.5 `usuarios`

Perfil de cada cuenta. La contraseña y el acceso los gestiona Supabase Auth.

| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `id` | uuid | PK, FK → `auth.users.id` (borrado en cascada) | Es el mismo identificador de la cuenta de Auth |
| `nombre` | text | NN | Nombre visible |
| `correo` | text | NN | Correo de la cuenta |
| `rol` | text | NN, por defecto `consultor`, solo `administrador`, `evaluador` o `consultor` | Rol de la persona |
| `activo` | boolean | NN, por defecto `true` | Una cuenta desactivada no puede entrar |

### 3.6 `organizaciones`

Organizaciones o proyectos que se evalúan.

| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `id` | uuid | PK, por defecto `gen_random_uuid()` | Identificador |
| `nombre` | text | NN, no puede quedar vacío | Nombre de la organización o del proyecto |
| `num_personas` | integer | NN, mayor que 0 | Tamaño del equipo |
| `perfil_objetivo` | text | NN, por defecto `''` | Perfil al que aspira. Texto libre |
| `creado_por` | uuid | FK → `usuarios.id`, por defecto `auth.uid()`, con índice | Quién la registró |
| `creado_en` | timestamptz | NN, por defecto `now()` | Fecha y hora de registro |

### 3.7 `evaluaciones`

Una evaluación de una organización frente a una norma.

| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `id` | uuid | PK, por defecto `gen_random_uuid()` | Identificador |
| `organizacion_id` | uuid | NN, FK → `organizaciones.id` (restringe el borrado), con índice | Organización evaluada |
| `norma_id` | uuid | NN, FK → `normas.id` (restringe el borrado), con índice | Norma contra la que se evalúa |
| `evaluador_id` | uuid | FK → `usuarios.id`, por defecto `auth.uid()`, con índice | Quién evalúa |
| `fecha` | date | NN, por defecto la fecha actual | Fecha de la evaluación |
| `porcentaje` | numeric(5,2) | NN, entre 0 y 100, por defecto 0 | Cumplimiento (CONTEXTO, sección 5) |
| `estado` | text | NN, por defecto `No iniciado`, uno de `No iniciado`, `En inicio`, `En progreso`, `Casi conforme`, `Conforme` | Estado de aplicación |
| `cerrada` | boolean | NN, por defecto `false` | Una evaluación cerrada conserva guardados su porcentaje y su estado aunque luego cambie la lista, y es de solo lectura (sección 4) |
| `creado_en` | timestamptz | NN, por defecto `now()` | Fecha y hora de creación |

### 3.8 `respuestas`

La respuesta a un ítem dentro de una evaluación.

| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `id` | uuid | PK, por defecto `gen_random_uuid()` | Identificador |
| `evaluacion_id` | uuid | NN, FK → `evaluaciones.id` (borrado en cascada), UQ junto con `item_id` | Evaluación |
| `item_id` | uuid | NN, FK → `items.id` (restringe el borrado), con índice | Ítem contestado |
| `valor` | text | NN, solo `C`, `P`, `NC` o `NA` | Cumple, cumple parcialmente, no cumple, no aplica |
| `observacion` | text | NN, por defecto `''` | Observaciones |
| `responsable` | text | NN, por defecto `''` | Quién responde por el ítem |
| `fecha` | date | Opcional | Fecha comprometida o de verificación |
| `accion_mejora` | text | NN, por defecto `''` | Acción propuesta para cerrar la brecha |

### 3.9 `evidencias`

Archivo o enlace que respalda una respuesta.

| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `id` | uuid | PK, por defecto `gen_random_uuid()` | Identificador |
| `respuesta_id` | uuid | NN, FK → `respuestas.id` (borrado en cascada), con índice | Respuesta que respalda |
| `tipo` | text | NN, solo `archivo` o `enlace` | Clase de evidencia |
| `ruta` | text | NN. Si el tipo es `enlace`, debe empezar por `http://` o `https://` | Ruta del archivo en el bucket privado, o la dirección del enlace |
| `descripcion` | text | NN, por defecto `''` | Descripción |
| `creado_en` | timestamptz | NN, por defecto `now()` | Fecha y hora de registro |

## 4. Reglas de integridad que impone la base

Las reglas que protegen la coherencia de los datos están en la base y no solo en la aplicación. Así valen también para quien use la API de Supabase directamente y para la clave secreta, que se salta RLS.

| Regla | Mecanismo | Migración |
|---|---|---|
| Una respuesta solo usa ítems de la norma de su evaluación | Disparador `item_de_la_norma` (error `23514`) | `politicas_rls` |
| Una evaluación o un apartado no cambian de norma, y un ítem no cambia de apartado | Disparadores `norma_fija` y `apartado_fijo` (error `23514`). Hay que borrarlos y crearlos de nuevo | `politicas_rls` |
| Quitar el rol o desactivar al último administrador activo falla. No cubre el borrado de la cuenta en Auth, que la aplicación no ofrece | Disparador `queda_un_administrador`, con un candado para que dos cambios simultáneos no lo burlen (error `23514`) | `ultimo_administrador` |
| Una evaluación cerrada no cambia ni se reabre, y no admite altas, cambios ni bajas de sus respuestas y evidencias | Disparadores `cerrada_fija` (sobre `evaluaciones`) y `evaluacion_abierta` (sobre `respuestas` y `evidencias`), error `55000`. Valen también para la clave secreta. No impiden borrar la evaluación completa | `evaluaciones_cerradas` |
| No se borra una norma, un ítem, una organización ni una familia que ya se usó | `ON DELETE RESTRICT` en las claves foráneas | `esquema_inicial` |
| Toda cuenta nueva tiene perfil y nace como consultor | Disparador `al_crear_cuenta` sobre `auth.users` | `esquema_inicial` |
| Una respuesta por ítem y evaluación | Restricción única `(evaluacion_id, item_id)` | `esquema_inicial` |
| Códigos únicos dentro de su ámbito | Únicos `(norma_id, codigo)` y `(apartado_id, codigo)`, además de `codigo` y `slug` de la norma | `esquema_inicial` |
| Valores permitidos | Restricciones `CHECK` en rol, estado, valor, tipo de evidencia, tipo de acceso, porcentaje y número de personas | `esquema_inicial` |
| Enlaces seguros | `CHECK` que exige `http://` o `https://` en `enlace_oficial` y en las evidencias de tipo enlace. Evita guardar enlaces del tipo `javascript:` | `esquema_inicial` |

## 5. Seguridad a nivel de datos

Todas las tablas tienen RLS (control por filas) activado. El rol `anon` no tiene permiso sobre ninguna tabla; lo único que puede ejecutar es la función `latido()`, que no lee datos. Cada migración concede de forma explícita lo que necesita, porque la exposición automática de tablas está desactivada (`auto_expose_new_tables = false`).

| Tabla | Leer | Escribir |
|---|---|---|
| `familias`, `normas`, `apartados`, `items` | Cualquier rol con cuenta activa | Administrador |
| `organizaciones`, `evaluaciones`, `respuestas`, `evidencias` | Cualquier rol con cuenta activa | Administrador y evaluador |
| `usuarios` | Cada quien su propio perfil; los demás perfiles, con cuenta activa | Solo el administrador, y solo las columnas `nombre`, `rol` y `activo`. Las altas y bajas se hacen en Auth con la clave secreta |
| Archivos del bucket `evidencias` | Cualquier rol con cuenta activa | Administrador y evaluador |

Las políticas se apoyan en dos funciones del esquema `privado`, que la API no expone:

- `privado.rol_activo()` devuelve el rol de quien hace la petición, o nulo si no tiene perfil o está desactivado.
- `privado.puede_evaluar()` es verdadero para administrador y evaluador.

La matriz de permisos por rol está en `docs/CONTEXTO.md`, sección 7.

**Almacén de evidencias.** El bucket `evidencias` es privado, con un máximo de 5 MB por archivo y una lista cerrada de tipos: PDF, PNG, JPG, WEBP, TXT, CSV, DOCX, XLSX y PPTX. No admite HTML ni SVG, que podrían ejecutar código al abrirse. Se sube y se descarga con URL firmada.

**Limitación:** los permisos del bucket no miran si la evaluación está cerrada. Con la API de Storage, un administrador o un evaluador podría borrar o sobrescribir el archivo de una evaluación cerrada.

## 6. Cambios sobre el modelo base y su justificación

El modelo base es la tabla 5 de la guía del docente, «Entidades mínimas del modelo de datos» (Gamboa, 2026), que permite ampliarlo si los cambios se justifican. El esquema conserva sus nueve entidades y todos sus atributos, salvo la contraseña, que no se guarda en `usuarios`. Los cambios se justifican por un requisito o una restricción del proyecto.

| Cambio | Justificación | Requisito |
|---|---|---|
| `usuarios` como perfil de `auth.users`, sin guardar la contraseña | La contraseña cifrada la guarda Supabase Auth. El perfil guarda lo propio del sistema: nombre, correo, rol y estado | RNF-03 |
| `usuarios.activo` (añadido) | Permite desactivar una cuenta sin borrarla | RF-15 |
| `familias.codigo` (añadido) | La importación del contenido reconoce la familia por su código y no la duplica | Contenido (CONTEXTO, sección 9) |
| `normas.slug` (añadido) | Es la dirección de cada ficha (`/normas/<slug>`) y la referencia entre normas vinculadas | RF-01, RF-03 |
| `normas.proposito`, `perfiles`, `contenido_principal` y `normas_vinculadas` (añadidos) | La ficha muestra propósito, perfiles, contenido principal y normas vinculadas. Las tres últimas son listas de textos cortos (`text[]`): una tabla aparte no aportaría nada. `normas_vinculadas` guarda `slug`, que alimenta el mapa | RF-02, RF-03 |
| `normas.fuentes` (añadido, `jsonb`) | Cada fuente tiene cita y, a veces, una dirección. Se guardan juntas y se validan en la aplicación | RF-02 |
| `normas.enlace_verificado_el` (añadido) | La aplicación enlaza al documento oficial y no lo copia, por derechos de autor. Se registra cuándo se verificó el enlace | RF-04 |
| `orden` en `normas` e `items` (añadido; en `apartados` ya estaba) | El orden de lectura lo decide el contenido, no el orden de inserción ni el alfabético | RF-01, RF-06 |
| `apartados.proceso` y `apartados.actividad` (añadidos) | La lista de verificación se organiza por proceso y actividad | RF-06 |
| `respuestas.accion_mejora` (añadido) | Cada brecha (ítem NC o P) lleva su acción de mejora | RF-12 |
| `evaluaciones.cerrada` (añadido) | El porcentaje y el estado guardados al cerrar se conservan aunque cambie la lista y son los que muestran la lista y el historial. El tablero y los reportes los recalculan (`arquitectura.md`, sección 5.11) | RF-14 |
| `creado_en` en `organizaciones`, `evaluaciones` y `evidencias`, y `organizaciones.creado_por` (añadidos) | Registran cuándo se creó cada fila, para ordenarlas, y quién registró la organización | RF-05, RF-14 |
| `normas.tipo` y `organizaciones.perfil_objetivo` como texto libre | No fijan en la base los valores de la familia 29110 | Extensibilidad |
| Únicos `(norma_id, codigo)` y `(apartado_id, codigo)` | La importación del contenido es idempotente: se actualiza por código en lugar de duplicar | Contenido (CONTEXTO, sección 9) |
| `ON DELETE RESTRICT` en lo que ya se evaluó | No se elimina una norma o un ítem que tenga evaluaciones | CONTEXTO, sección 6 |
| Disparadores de integridad y esquema `privado` | La coherencia no depende de que cada pantalla la compruebe, ni siquiera con la clave secreta | RNF-03 |
| Índices en las claves foráneas usadas para filtrar y unir | Apoyan que la ficha y la lista carguen en menos de 2 s | RNF-04 |
| Función `latido()` | Permite una consulta mínima y sin datos para que Supabase no pause el proyecto por inactividad | Riesgo del plan gratuito (CONTEXTO, sección 2) |

## 7. Migraciones

Las migraciones están en `supabase/migrations/` y se aplican en orden. El nombre de cada archivo empieza con su fecha y hora.

| Archivo | Fecha | Tarea | Contenido |
|---|---|---|---|
| `20261205190000_esquema_inicial.sql` | 5 dic 2026 | DOM-02 | Nueve tablas, restricciones, índices, perfil automático al crear una cuenta y permisos iniciales de solo lectura |
| `20261205232033_politicas_rls.sql` | 5 dic 2026 | DOM-04 | Esquema `privado`, políticas por rol y disparadores de integridad |
| `20261205232037_bucket_evidencias.sql` | 5 dic 2026 | DOM-04 | Bucket privado `evidencias` y sus permisos |
| `20261206011754_ultimo_administrador.sql` | 6 dic 2026 | DOM-05 | Siempre queda un administrador activo |
| `20261206022015_latido.sql` | 6 dic 2026 | DOM-06 | Función `latido()` para la tarea programada que evita la pausa |
| `20261206183000_evaluaciones_cerradas.sql` | 6 dic 2026 | SAR-05 | Disparadores que vuelven de solo lectura una evaluación cerrada, con sus respuestas y evidencias. No crea tablas ni columnas |

Solo Doménica aplica migraciones a la base en la nube (CONTEXTO, sección 6). Cualquier cambio de esquema entra por una migración nueva en un pull request. Si la nube tiene todas se comprueba con `npx supabase db push --remote --dry-run` y se registra en `docs/evidencias/14-configuracion.md`, sección 7.

Los tipos de TypeScript de la base se generan con `npm run db:types` y quedan en `src/lib/supabase/database.types.ts`.

## 8. Datos de desarrollo

`supabase/seed.sql` carga una familia y una norma ficticias (`DEMO` y `DEMO-1`, con 2 apartados y 6 ítems), tres cuentas de prueba (administrador, evaluador y consultor) y una organización de ejemplo con una evaluación de 5 respuestas y una evidencia de tipo enlace. Se aplica con `npm run db:reset` en la base **local** y en el CI. Nunca se carga en la nube: sus claves de desarrollo son públicas.

El contenido real de las normas no viene del seed: se importa desde `content/` (ver `arquitectura.md`, sección 5.8).
