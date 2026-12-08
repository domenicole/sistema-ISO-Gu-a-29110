# Presentación · ISO-Guía 29110

Plantilla de contenido para las diapositivas de la exposición de 10 minutos (entregable 7): 2,5 minutos por persona, con los tramos de la sección «Exposición» de [`PLAN_TAREAS.md`](../PLAN_TAREAS.md). El orden sigue el recorrido de la demo, desde la biblioteca hasta el reporte. Es una **propuesta**: el equipo la ajusta en el ensayo del miércoles 9.

Cada diapositiva indica quién la presenta, el tiempo aproximado y qué mostrar. Las cifras se copian de los documentos citados en su versión final; no se escriben de memoria.

Formato sugerido: fondo claro, una idea por diapositiva, texto de 24 pt como mínimo, capturas del sistema real en lugar de texto cuando sea posible.

---

## 1. Portada · Doménica · 0:00

- ISO-Guía 29110: biblioteca, autoevaluación y tablero para la familia ISO/IEC 29110.
- Aseguramiento de la Calidad del Software, NRC 36844/5. Docente: Ing. Diego Gamboa Mgtr.
- Equipo: Doménica, Jeancarlo, Saray y Danny.
- 9 de diciembre de 2026.

## 2. Problema y objetivo · Doménica · 0:15

- Las VSE (hasta 25 personas) no tienen un lugar único para entender la familia, llegar al documento oficial y medir cuánto cumplen.
- Objetivo: una aplicación web con biblioteca, acceso a documentos, listas de verificación y tablero.
- Fuente: [`docs/informe/introduccion.md`](../informe/introduccion.md).

## 3. Arquitectura · Doménica · 0:45

- Diagrama de tres capas: presentación (Next.js), negocio (servicios y dominio), datos (repositorios y Supabase).
- ESLint impide saltarse capas; el CI lo comprueba en cada pull request.
- Fuente: diseño de software (DOM-09).

## 4. Seguridad, roles y despliegue · Doménica · 1:30

- Tabla de roles: administrador, evaluador y consultor.
- Permisos en el servidor y en la base (RLS), no solo en la interfaz.
- Despliegue en Vercel y Supabase; consulta diaria para que la base no se pause.
- **Demo:** iniciar sesión en el sistema desplegado.

## 5. Biblioteca y fichas · Jeancarlo · 2:30

- Índice por grupos, buscador sin tildes ni mayúsculas, mapa de la familia.
- Ficha: propósito, introducción propia con fuentes, perfiles, normas vinculadas.
- **Demo:** Biblioteca → buscar → Mapa de la familia → abrir una ficha.

## 6. Acceso al documento y derechos de autor · Jeancarlo · 3:45

- Botón «Descargar o consultar norma» con tipo de acceso (gratuito, de pago, institucional) y fecha de verificación del enlace.
- No se guarda ni se sube el texto de las normas; los enlaces se revisan con `npm run content:links` y a mano.

## 7. Otra familia sin cambiar código · Jeancarlo · 4:15

- Extensibilidad: ISO/IEC 25010 registrada solo desde «Contenido» (administración).
- Aparece en biblioteca, mapa, ficha, lista de verificación y tablero; la prueba `admin-contenido.spec.ts` lo comprueba.
- **Demo:** ver el guion, paso 3.

## 8. Gestión con el Perfil Básico · Saray · 5:00

- El proyecto se gestionó con ISO/IEC 29110 Perfil Básico: GP (gestión del proyecto) e IS (implementación).
- Captura de la carpeta de evidencias: enunciado, plan, actas, especificación, trazabilidad, pruebas, mantenimiento y aceptación.
- Fuente: [`docs/evidencias/`](../evidencias/).

## 9. Lista de verificación · Saray · 6:00

- Organización activa → «Evaluar» desde la ficha → ítems por proceso y actividad.
- C, P, NC y NA en 2 clics; evidencias, responsable, fecha y acción de mejora.
- **Demo:** ver el guion, paso 4.

## 10. Cálculo y tablero · Danny · 7:30

- Fórmula: (C + 0,5 × P) / (T − NA) × 100 y tabla de estados.
- Tablero: cumplimiento global, estado por norma, avance por proceso.
- **Demo:** ver el guion, paso 5.

## 11. Brechas, historial y reportes · Danny · 8:30

- Brechas (NC y P) con su acción de mejora; evolución entre evaluaciones.
- Reporte PDF y hoja de cálculo.
- **Demo:** descargar el reporte.

## 12. Pruebas y cierre · Danny · 9:15

- Cifras de [`11-informe-pruebas.md`](../evidencias/11-informe-pruebas.md): pruebas de Vitest y Playwright, cobertura, violaciones de accesibilidad y defectos corregidos.
- Trazabilidad: cada requisito con su prueba ([`09-matriz-trazabilidad.md`](../evidencias/09-matriz-trazabilidad.md)).
- Cierre: lo logrado y lo pendiente, dicho con honestidad.
