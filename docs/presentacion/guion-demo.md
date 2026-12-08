# Guion de la demo · ISO-Guía 29110

Recorrido en vivo para la exposición de 10 minutos. Cada paso corresponde a una diapositiva de [`diapositivas.md`](diapositivas.md). Los nombres entre comillas son los textos reales de la interfaz.

## Preparación (antes de la exposición)

- [ ] El sistema desplegado responde y el contenido de las 14 partes está importado en la nube.
- [ ] Hay una cuenta de cada rol para la demo. Las contraseñas **no** se escriben en el repositorio ni en las diapositivas.
- [ ] La familia ISO/IEC 25010 de demostración ya está creada desde «Contenido», con una norma y al menos 5 ítems, para no gastar tiempo en formularios (paso 3).
- [ ] Existe una organización de ejemplo con una evaluación cerrada y otra abierta, para que el tablero muestre evolución y brechas (pasos 5 y 6).
- [ ] Pestañas abiertas en el orden de la demo; zoom del navegador al 125 %.
- [ ] Plan B si falla internet o el despliegue: el sistema en local (`npm run dev`, base local) o las capturas del manual de usuario.
- [ ] Ensayo cronometrado con las 4 personas.

## Paso 1 · Acceso y roles · Doménica · 1:30

1. Abrir el sistema desplegado: sin sesión, cualquier ruta lleva a la pantalla de acceso.
2. Entrar como consultor y mostrar que la navegación no ofrece la administración.
3. Mencionar que, si el consultor escribe a mano una dirección de administración, el servidor lo envía a «sin permiso».
4. Salir y entrar como administrador para el resto de la demo.

## Paso 2 · Biblioteca, mapa y ficha · Jeancarlo · 2:30

1. «Biblioteca»: los cuatro grupos y la navegación por capítulos.
2. Buscar una palabra sin tilde (por ejemplo «planificacion») y mostrar que encuentra resultados con tilde.
3. «Mapa de la familia»: las relaciones entre partes; abrir una ficha desde un recuadro.
4. En la ficha: propósito, introducción con fuentes y el botón «Descargar o consultar norma» con su tipo de acceso y la fecha de verificación. Abrirlo: se abre en otra pestaña, en el sitio oficial.

## Paso 3 · Otra familia sin cambiar código · Jeancarlo · 4:15

1. «Contenido»: mostrar la familia ISO/IEC 25010 creada desde la interfaz.
2. Agregar en vivo un ítem con «Agregar ítem» para mostrar la validación.
3. Volver a «Biblioteca» y mostrar que la familia aparece con su grupo, sin haber tocado el código.

## Paso 4 · Lista de verificación · Saray · 6:00

1. «Organizaciones»: elegir la organización de ejemplo como activa.
2. Desde la ficha de una norma, «Evaluar».
3. Marcar un ítem con «Cumple» (2 clics desde la ficha) y otro con «No cumple».
4. Abrir el detalle de un ítem: responsable, fecha, observación, acción de mejora y una evidencia por enlace.
5. Señalar el porcentaje y el estado recalculados en el encabezado de la lista.

## Paso 5 · Tablero · Danny · 7:30

1. «Tablero de estado»: cumplimiento global de la organización.
2. Detalle: «Estado por norma», gráfico y avance por proceso.
3. Comparar un valor con el cálculo a mano de la diapositiva de la fórmula.

## Paso 6 · Brechas, historial y reporte · Danny · 8:30

1. «Brechas pendientes»: filtrar por valor y señalar una brecha sin acción de mejora.
2. «Evolución entre evaluaciones»: diferencia en puntos porcentuales entre la evaluación cerrada y la abierta.
3. Descargar el reporte en PDF desde «Estado por norma» y abrirlo.

## Si algo falla durante la demo

- No improvisar arreglos en vivo: pasar al plan B y seguir con el tiempo.
- Si una página tarda, explicar mientras carga lo que se va a ver; no recargar varias veces.
