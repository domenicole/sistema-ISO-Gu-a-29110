@AGENTS.md

# ISO-Guía 29110: reglas para Claude Code

Proyecto universitario de 4 personas. Responder y documentar en español.

## Antes de trabajar
1. Identifica a la persona (pregunta si no lo dijo) y comprueba que `git config user.name` y `user.email` sean suyos.
2. Lee `docs/CONTEXTO.md` y **solo su sección** de `docs/PLAN_TAREAS.md`.
3. Trabaja una tarea a la vez y respeta los dueños de carpetas (CONTEXTO, sección 3).

## Comandos
- `npm run dev` · `npm run db:start` · `npm run db:reset`
- `npm run test` (Vitest) · `npm run test:e2e` (Playwright)
- `npm run verify` (lint, tipos, pruebas, build, E2E) antes de cada PR
- `npm run graph` actualiza el grafo de graphify

## Reglas
- Capas: presentación → servicios/dominio → repositorios. ESLint las hace cumplir; no desactivar la regla.
- Para componentes React y páginas usa la skill `vercel-react-best-practices`.
- Antes de **cada commit** ejecuta `/simplify` sobre los cambios y aplica lo que corresponda.
- No lances los 4 agentes de `/simplify` a la vez: usa solo el enfoque más relevante para el cambio.
- Commits en español con ID de tarea; confirmar con la persona antes de hacer commit o push. Nunca *squash* ni commits a nombre de otra persona.
- Commits y PR sin líneas `Co-Authored-By` ni firmas de herramientas.
- No inventar contenido de normas, actas, firmas ni resultados de pruebas. Lo no comprobado se marca `POR VERIFICAR`.
- Repositorio público: no subir secretos, PDF de normas ISO ni la guía del docente.