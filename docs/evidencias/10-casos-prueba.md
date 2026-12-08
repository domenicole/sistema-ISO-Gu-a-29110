# Casos y procedimientos de prueba · ISO-Guía 29110

| Campo | Valor |
|---|---|
| Producto de trabajo | Casos y procedimientos de prueba (ISO/IEC 29110, Perfil Básico, actividad IS.5) |
| Versión | 1.0 |
| Fecha | 7 de diciembre de 2026 |
| Elaboró | Danny (PR y pruebas) |
| Base | Requisitos RF y RNF de [`docs/CONTEXTO.md`](../CONTEXTO.md) (sección 5) y las pruebas automatizadas de `tests/` |

Cada requisito tiene al menos un caso de prueba. Casi todos están automatizados: el procedimiento es el propio archivo de prueba, que se ejecuta con los comandos de la sección 1. Los casos manuales se marcan como tales y su procedimiento se describe paso a paso. Los resultados obtenidos están en [`11-informe-pruebas.md`](11-informe-pruebas.md).

## 1. Procedimiento general

1. Instalar dependencias con `npm ci` y levantar la base local con `npm run db:start` (necesita Docker).
2. Exportar las variables de la base local (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`) a partir de `npx supabase status -o env`. Sin ellas, las pruebas de integración se omiten y las E2E que necesitan sesión no se pueden ejecutar.
3. Ejecutar `npm run test` (unitarias e integración, Vitest) y `npm run test:e2e` (Playwright con axe).
4. Antes de cada pull request ejecutar `npm run verify`, que encadena lint, tipos, Vitest, compilación y E2E. Con `CI=1` las E2E corren sobre la compilación de producción (`npm start`).

Niveles de prueba:

| Nivel | Herramienta | Carpeta | Qué cubre |
|---|---|---|---|
| Unitaria | Vitest | `tests/unit/` | Dominio y servicios sin base de datos: cálculo, validaciones, formato |
| Integración | Vitest + Supabase local | `tests/integration/` | Políticas RLS, almacenamiento de evidencias, importador, historial y usuarios |
| E2E | Playwright | `tests/e2e/` | Flujos completos por rol, clics, tiempos de carga y accesibilidad con axe |

## 2. Casos por requisito funcional

| ID | Requisito | Caso de prueba | Datos | Resultado esperado | Tipo y archivo |
|---|---|---|---|---|---|
| CP-01 | RF-01 | El índice agrupa las normas por tipo y cada una abre su ficha; cada norma de `content/` aparece en la biblioteca | Contenido real de `content/iso-29110/` importado a la base local | Las normas aparecen en su grupo con enlace a la ficha | E2E · `biblioteca.spec.ts` |
| CP-02 | RF-01 | El buscador no distingue tildes ni mayúsculas, busca también en los ítems e informa cuando no hay resultados | Términos con y sin tilde | Resultados correctos; mensaje «sin resultados» con vuelta al índice | E2E · `biblioteca.spec.ts`; unitaria · `biblioteca.test.ts` |
| CP-03 | RF-02 | Cada JSON de contenido cumple el formato: introducción, al menos una fuente, al menos 5 ítems y códigos sin repetir | Todos los archivos de `content/` | Ningún error de validación | Unitaria · `contenido.test.ts` |
| CP-04 | RF-02 | La ficha muestra todos sus campos, incluidas la introducción y las fuentes | Norma de prueba | Se ven propósito, introducción, audiencia, contenido, fuentes y normas vinculadas | E2E · `normas.spec.ts` |
| CP-05 | RF-03 | El mapa dibuja capítulos, normas y una línea por cada par vinculado; cada recuadro se alcanza con teclado y abre su ficha | Normas vinculadas de prueba | Mapa navegable y vista en texto con los mismos vínculos | E2E · `mapa.spec.ts`; unitaria · `mapa.test.ts` |
| CP-06 | RF-04 | El botón de acceso abre el enlace oficial en otra pestaña e indica el tipo de acceso; sin enlace verificado lo indica en lugar del botón | Norma con y sin enlace | Enlace con `target` nuevo y tipo visible; aviso cuando falta | E2E · `normas.spec.ts`, `biblioteca.spec.ts` |
| CP-07 | RF-05 | Registrar una organización con nombre, tamaño del equipo y perfil objetivo | Organización de prueba | Se guarda y queda activa para evaluar | E2E · `evaluacion.spec.ts`; unitaria · `organizaciones.test.ts` |
| CP-08 | RF-06 | La lista de verificación se organiza por proceso, actividad y tarea; sin organización activa, «Evaluar» pide elegirla | Norma de prueba con apartados | Ítems agrupados por proceso y actividad | E2E · `lista-verificacion.spec.ts`; unitaria · `lista-verificacion.test.ts` |
| CP-09 | RF-07 | Marcar C, P, NC y NA y comprobar que siguen marcados al recargar | Evaluación abierta | Los cuatro valores persisten | E2E · `evaluacion.spec.ts`, `lista-verificacion.spec.ts` |
| CP-10 | RF-08 | Guardar responsable, fecha, observación y acción de mejora; subir, abrir y quitar un archivo; rechazar archivos de más de 5 MB o de tipo no permitido | Archivo válido, archivo grande, enlace | Se guarda lo válido y se rechaza lo inválido; «Cumple» sin evidencia avisa | E2E · `evidencias.spec.ts`; integración · `evidencias.test.ts`; unitaria · `reglas-evidencias.test.ts` |
| CP-11 | RF-09 | Porcentaje por norma, por proceso y por organización con la fórmula (C + 0,5·P) / (T − NA) × 100 | Casos límite: sin respuestas, todo C, todo NC, todo NA, solo P, 39 C + 2 P de 100 (= 40 %), 8 C + 2 NA de 10 (= 100 %) | Valores redondeados a 2 decimales; la organización suma C, P, T y NA sin promediar porcentajes | Unitaria · `cumplimiento.test.ts`, `tablero.test.ts` |
| CP-12 | RF-09 | El tablero de una organización coincide con un cálculo hecho a mano | Organización propia: evaluación cerrada al 50 % y abierta al 70 %; Gestión 100 %, Implementación 25 % | Indicadores, estado por norma y avance por proceso iguales al cálculo a mano | E2E · `tablero.spec.ts` (datos en `datos-tablero.ts`) |
| CP-13 | RF-10 | El estado se asigna según la tabla de rangos sobre el valor sin redondear | 39,5 %, 99,6 % y 99,999 % (este se muestra como 100) | 39,5 % es «En inicio»; 99,6 % y 99,999 % son «Casi conforme»; solo 100 % exacto es «Conforme» | Unitaria · `cumplimiento.test.ts`; E2E · `tablero.spec.ts` («No iniciado») |
| CP-14 | RF-11 | La portada del tablero muestra el cumplimiento global por organización y lleva a su detalle con indicadores y gráficos | Organización de prueba | Gráfico y tabla con los mismos valores | E2E · `tablero.spec.ts` |
| CP-15 | RF-12 | Las brechas (NC y P) se filtran por norma, proceso y valor, y se señalan las que no tienen acción de mejora | A.2.1 en P con acción; A.2.3 en NC sin acción | Filtros correctos; aviso «Sin acción de mejora» | E2E · `tablero.spec.ts`; unitaria · `brechas.test.ts` |
| CP-16 | RF-13 | Descargar el reporte en PDF y en hoja de cálculo; sin sesión lleva a iniciar sesión; una evaluación inexistente responde 404 | Evaluación abierta y cerrada | Archivos con nombre `reporte-<norma>-<fecha>`, tildes correctas y celdas sin fórmulas | E2E · `reportes.spec.ts`; unitaria · `reportes.test.ts` |
| CP-17 | RF-14 | Al cerrar una evaluación queda de solo lectura y aparece en el historial; la siguiente parte de sus respuestas; el tablero compara 50 % → 70 % (+20 pp) | Dos evaluaciones de la misma norma | Historial y diferencia en puntos porcentuales correctos | E2E · `evaluacion.spec.ts`, `tablero.spec.ts`; integración · `historial.test.ts` |
| CP-18 | RF-15 | El administrador crea familia, norma, apartados e ítems desde la interfaz; no puede borrar lo ya evaluado; se valida y avisa de códigos repetidos | Familia y norma de prueba | La norma aparece en biblioteca, mapa, ficha y lista | E2E · `admin-contenido.spec.ts`; unitaria · `admin-contenido.test.ts` |
| CP-19 | RF-15 | El administrador crea cuentas, cambia roles y desactiva; el único administrador no puede quitarse el rol | Cuentas de prueba | Cambios aplicados; la cuenta desactivada pierde el acceso | E2E · `usuarios.spec.ts`; integración · `usuarios.test.ts` |

## 3. Casos por requisito no funcional

| ID | Requisito | Caso de prueba | Resultado esperado | Tipo y archivo |
|---|---|---|---|---|
| CP-20 | RNF-01 | Desde la ficha se marca un ítem en 2 clics | Un ítem marcado con 2 clics como máximo | E2E · `evaluacion.spec.ts`, `lista-verificacion.spec.ts` |
| CP-21 | RNF-02 | Las respuestas y las evaluaciones cerradas se conservan al recargar | Los valores siguen marcados | E2E · `evaluacion.spec.ts` |
| CP-22 | RNF-03 | Sin sesión todas las rutas, menos `/login`, llevan a iniciar sesión; las escrituras sin sesión no pasan; un correo inexistente recibe el mismo mensaje que una contraseña errónea | Redirección a `/login`; mismo mensaje en ambos casos | E2E · `auth.spec.ts`; unitaria · `auth.test.ts` |
| CP-23 | RNF-03 | Los roles limitan edición y consulta en la interfaz y en la base (RLS) | El consultor no crea evaluaciones ni sube evidencias; las rutas de administración llevan a `/sin-permiso` | E2E · `auth.spec.ts`, `evidencias.spec.ts`; integración · `rls.test.ts` |
| CP-24 | RNF-04 | La ficha, la lista de verificación y el tablero cargan en menos de 2 s | Tiempo medido menor a 2000 ms | E2E · `calidad.spec.ts`, `normas.spec.ts`, `biblioteca.spec.ts`, `tablero.spec.ts` |
| CP-25 | RNF-05 | Lint y tipos sin errores; README con instalación | `npm run lint` y `npm run typecheck` terminan sin errores | Automatizada dentro de `npm run verify`; revisión manual del README |
| CP-26 | RNF-06 | Instalar el sistema en otro equipo siguiendo solo el manual técnico | El sistema arranca y pasa `npm run verify` | **Manual.** Procedimiento en `docs/informe/pruebas.md`, sección «Portabilidad» |
| CP-27 | RNF-07 | Las 11 rutas cumplen WCAG 2 A y AA en modo claro y oscuro, además de `/login` y `/sin-permiso` | 0 violaciones de axe | E2E · `calidad.spec.ts` y la prueba de accesibilidad de cada archivo |
| CP-28 | RNF-07 | Del inicio a la descarga del reporte solo con el teclado; el primer Tab muestra «Saltar al contenido» | Se llega al enlace de descarga sin usar el ratón | E2E · `calidad.spec.ts`, `estructura.spec.ts`, `mapa.spec.ts` |

## 4. Criterios de aceptación de la ejecución

- Todas las pruebas automatizadas pasan con la base local activa (ninguna omitida).
- Cero violaciones de accesibilidad en axe.
- Todo defecto encontrado se registra en el informe con su corrección y la prueba que lo cubre.
