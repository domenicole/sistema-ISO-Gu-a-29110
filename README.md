# ISO-Guía 29110

Biblioteca digital, lista de verificación y tablero de estado de la familia ISO/IEC 29110.
Proyecto de Aseguramiento de la Calidad del Software, ESPE.

- [Contexto general](docs/CONTEXTO.md)
- [Plan de tareas por integrante](docs/PLAN_TAREAS.md)

## Requisitos
- Node.js 22.20 o superior (recomendado 24)
- Git
- Docker Desktop (para Supabase local) o las claves del proyecto en la nube
- Python (solo para instalar graphify)
- Claude Code (opcional)

## Instalación

```bash
git clone https://github.com/domenicole/sistema-ISO-Gu-a-29110.git
cd sistema-ISO-Gu-a-29110

# Identidad propia (correo verificado en tu GitHub)
git config user.name "Tu Nombre"
git config user.email "tu-correo"

npm ci
npx playwright install chromium

cp .env.example .env.local   # completar valores
npm run db:start             # opcional: Supabase local, requiere Docker
npm run dev                  # http://localhost:3000
```

> La base de datos y el login se agregan en las tareas DOM-02 y DOM-03.

## graphify (mapa del código para Claude Code)

El repositorio ya trae la skill y los *hooks* en `.claude/`. Falta instalar el programa en cada equipo:

```bash
python -m pip install --user uv
python -m uv tool install --python 3.13 graphifyy   # no admite Python 3.15
python -m uv tool update-shell                      # si "graphify" no se reconoce
npm run graph
```

Sin graphify instalado, Claude Code mostrará avisos de *hook*. La carpeta `graphify-out/` es local y no se sube.

## Skills de Claude Code
| Skill | Origen | Uso |
|---|---|---|
| `graphify` | `.claude/skills/` | Preguntas sobre el código |
| `vercel-react-best-practices` | `.claude/skills/` (versión fijada en `skills-lock.json`) | Al escribir React y Next.js |
| `/simplify` | Integrada en Claude Code | Antes de cada pull request |

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Compilación de producción |
| `npm run lint` / `npm run typecheck` | Estilo, reglas de capas y tipos |
| `npm run test` / `npm run test:coverage` | Pruebas unitarias e integración (Vitest) |
| `npm run test:e2e` | Pruebas de extremo a extremo (Playwright) |
| `npm run verify` | Todo lo anterior |
| `npm run db:start` / `db:reset` / `db:stop` | Supabase local |

## Estructura

```
src/app, src/components    Presentación
src/services, src/domain   Lógica de negocio
src/repositories, src/lib  Datos
content/                   Normas y listas de verificación (JSON)
supabase/                  Esquema y migraciones
tests/                     unit, integration, e2e
docs/                      Contexto, plan, evidencias, manuales
```
