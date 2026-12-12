# Justificación tecnológica

| Campo | Valor |
|---|---|
| Proyecto | ISO-Guía 29110 (Aseguramiento de la Calidad del Software, ESPE) |
| Producto de trabajo | Justificación de las tecnologías elegidas (IS.3) |
| Responsable | Doménica (DIS y LT) |
| Fuente | `docs/CONTEXTO.md` (sección 2), `package.json`, `supabase/config.jsonc`, `vercel.json` y `.github/workflows/` |
| Estado del documento | Borrador sin revisión (ver `docs/evidencias/08-diseno-software.md`) |

> **Uso de IA.** Este borrador lo redactó Claude Code (IA) a partir de los archivos del repositorio y de `docs/CONTEXTO.md`. Las razones de cada elección se apoyan en una restricción o requisito del proyecto, que se cita. Las alternativas se mencionan como contraste técnico: el equipo no dejó registro de una comparación formal, y este documento no afirma que la haya hecho. Debe revisarlo una persona del equipo antes de entregarlo.

## 1. Criterios de selección

Las tecnologías se eligieron para cumplir estas condiciones del proyecto:

| Criterio | Origen | Qué exige a la tecnología |
|---|---|---|
| Plazo corto y equipo de 4 personas que trabajan en paralelo | CONTEXTO, secciones 1 y 3 | Un solo lenguaje y un solo repositorio. Que cada persona pueda trabajar en su carpeta sin pisar a las demás |
| Costo cero | CONTEXTO, sección 2 | Planes gratuitos para base de datos, despliegue e integración continua |
| Seguridad por rol | RNF-03, CONTEXTO, sección 7 | Cuentas con contraseña cifrada y permisos que se validan en el servidor y en la base, no solo ocultando botones |
| Mantenibilidad | RNF-05 | Capas verificables de forma automática, pruebas y documentación de instalación |
| Portabilidad | RNF-06 | Que otra persona instale el sistema en su equipo siguiendo solo el manual |
| Accesibilidad | RNF-07 | Control del contraste y pruebas automáticas de accesibilidad |
| Extensibilidad | CONTEXTO, sección 4 | Otras familias de normas se registran sin cambiar código |

## 2. Tecnologías elegidas

Las versiones son las de `package.json`, que no cambió entre el 6 y el 8 de diciembre de 2026 (`git diff abf460b f1f77d6 -- package.json` no muestra diferencias).

| Componente | Elección y versión | Por qué | Alternativa frecuente y por qué no |
|---|---|---|---|
| Aplicación web | Next.js 16.5 (App Router), React 19.3 | Un solo lenguaje y un solo repositorio para presentación, negocio y datos. Las páginas, las acciones y las rutas se ejecutan en el servidor, así que las consultas y la clave secreta nunca llegan al navegador. Se despliega directo en Vercel | Una aplicación de una sola página (SPA) más una API aparte exigiría dos proyectos y dos despliegues, y más superficie de seguridad para un equipo de cuatro |
| Lenguaje | TypeScript 5 | Los tipos de la base se generan (`npm run db:types`): un cambio de columna rompe la compilación en lugar de fallar en producción | JavaScript sin tipos: los errores de nombres de columnas aparecerían al ejecutar |
| Estilos | Tailwind CSS 4.3 | Rapidez para el equipo y control de los colores y del contraste en modo claro y oscuro (RNF-07) | Una biblioteca de componentes completa impondría su propio aspecto y su contraste |
| Base de datos | PostgreSQL 17 (Supabase) | El modelo es relacional: nueve tablas con claves foráneas, restricciones y disparadores que impiden datos incoherentes (`modelo-datos.md`) | Una base de documentos (NoSQL) no impondría esa integridad en la propia base |
| Cuentas | Supabase Auth | Guarda las contraseñas cifradas y gestiona las sesiones. El equipo no escribe ni almacena credenciales (RNF-03) | Programar el registro, el cifrado y las sesiones propias es un riesgo de seguridad y de tiempo |
| Permisos | RLS de PostgreSQL | Los permisos por rol viven en la base: valen aunque alguien llame a la API sin pasar por la aplicación (RNF-03) | Comprobar el rol solo en la aplicación dejaría la base abierta a cualquier otro cliente |
| Archivos | Supabase Storage (bucket privado) | Mismas cuentas y mismos permisos que la base. Admite subir con URL firmada, que evita el límite de 1 MB de las Server Actions | Guardar archivos en el servidor de la aplicación no es posible en un entorno sin disco persistente |
| Validación | Zod 4.6 | Un mismo esquema valida los JSON del contenido, los formularios y la entrada de los servicios, y deriva los tipos | Validar a mano en cada lugar duplica reglas |
| Gráficos | Recharts 3.11 | Se integra con React. Lo usa `src/components/tablero/grafico-cumplimiento.tsx`: cada gráfico va con su tabla de los mismos datos y el porcentaje escrito en cada barra, para que no dependa solo del color (RNF-07) | Dibujar gráficos con SVG propio |
| Reportes | `@react-pdf/renderer` 4.9 (PDF) y `write-excel-file` 4.1 (XLSX) | Se generan en el servidor (`src/app/reportes/` y `src/services/reportes.ts`), sin depender de programas instalados en el equipo. En el XLSX todo el texto va como cadena, para que Excel no evalúe como fórmula lo que una persona escribió | Generar el PDF desde una captura de pantalla pierde calidad y el texto no se puede seleccionar |
| Pruebas unitarias y de integración | Vitest 5.1 | Ejecuta TypeScript directamente y es rápido. Las pruebas de integración usan la base local | Jest necesita más configuración para TypeScript y módulos ES |
| Pruebas de extremo a extremo | Playwright 1.65 y axe-core | Prueba flujos reales en un navegador y por rol. Con axe revisa la accesibilidad de cada página. El reporte HTML sirve de evidencia (IS.4 e IS.5) | Pruebas manuales: no se repiten ni dejan evidencia |
| Reglas de arquitectura | ESLint 10 (`no-restricted-imports`) | Hace fallar `npm run lint` y el CI si una capa importa lo que no debe (RNF-05) | Convenciones escritas sin comprobación automática se olvidan |
| Despliegue | Vercel, plan Hobby | Gratuito y conectado a GitHub: al fusionar en `main` compila y publica | Alquilar un servidor propio añade administración y costo |
| Integración continua | GitHub Actions | Gratuito en un repositorio público. Levanta una base local desechable para que las pruebas de integración y E2E se ejecuten de verdad | Un CI externo añadiría otra cuenta y otra configuración |
| Base local | Supabase CLI 3.5 y Docker | Cada integrante trabaja con una base idéntica a la de la nube, creada con las mismas migraciones (RNF-06) | Compartir una sola base de pruebas haría que las pruebas se pisen entre sí |
| Scripts | `tsx` 4.23 | Ejecuta los programas de `scripts/` (importación de contenido y verificación de enlaces) escritos en TypeScript | Reescribirlos en otro lenguaje rompe la regla de un solo lenguaje |

Versión mínima de Node.js: 22.20 (`engines` en `package.json`). El CI usa Node 24.

## 3. Riesgos de la tecnología y cómo se atienden

| Riesgo | Efecto | Medida |
|---|---|---|
| Supabase pausa los proyectos gratuitos con poca actividad durante 7 días | El sistema deja de responder | Un workflow de GitHub Actions consulta la función `latido()` todos los días. Sus ejecuciones se registran en `docs/evidencias/14-configuracion.md`, sección 7. `POR VERIFICAR`: que una consulta diaria baste para evitar la pausa, lo que solo se sabe observando más de 7 días (DOM-06) |
| Las Server Actions aceptan como máximo 1 MB | No se pueden subir evidencias por ahí | Las evidencias se suben directo a Storage con URL firmada (`arquitectura.md`, sección 5.7) |
| Next.js 16 cambió APIs y convenciones respecto de versiones anteriores | Se puede escribir código que ya no corresponde | `AGENTS.md` obliga a leer la guía de `node_modules/next/dist/docs/` antes de escribir código de Next |
| Dependencia de un proveedor para cuentas y archivos | Cambiar de proveedor exigiría reescribir esas partes | El esquema son migraciones SQL de PostgreSQL. Las partes propias de Supabase son Auth y Storage, y quedan aisladas en la capa de datos |
| Los sitios de ISO bloquean a los lectores automáticos | No se pueden comprobar los enlaces oficiales con un programa | Los enlaces se abren a mano y se registra la fecha en `enlace_verificado_el` (JEA-08) |
| Un secreto filtrado en un repositorio público | Acceso indebido a la base | `.env.local` está ignorado por Git. La clave secreta solo se lee en el servidor (`server-only`). El repositorio no guarda secretos, PDF de normas ni la guía del docente |

## 4. Herramientas de apoyo al desarrollo

El repositorio incluye configuración para trabajar con Claude Code (skills y *hooks* en `.claude/`, descritos en `README.md`) y con *graphify*, que construye un mapa del código para consultarlo. No forman parte del producto: no se despliegan ni la aplicación depende de ellas.

La declaración de uso de IA del informe final la redacta el equipo (CONTEXTO, sección 13).
