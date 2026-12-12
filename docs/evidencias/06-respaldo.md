# Evidencia 06 · Respaldo del repositorio

| Campo | Valor |
|---|---|
| Proyecto | ISO-Guía 29110 |
| Proceso y actividad | Gestión del proyecto (GP), actividad GP.2: ejecución del plan |
| Producto de trabajo | Respaldo del repositorio del proyecto |
| Responsable | Doménica (LT) |
| Estado | **Procedimiento listo. Ningún respaldo hecho todavía** |

> **Uso de IA.** Este borrador lo redactó Claude Code (IA). El procedimiento usa comandos estándar de Git. **No se ha ejecutado ningún respaldo:** la tabla de la sección 3 está vacía a propósito, y cada fila la completa quien haga el respaldo, con datos reales.

## 1. Qué se respalda y por qué fuera de GitHub

El repositorio vive en GitHub. Un respaldo en el mismo lugar no protege de perder la cuenta, el repositorio o el acceso. Por eso se genera un archivo `git bundle`, que contiene **todo el historial** (ramas, etiquetas y commits de las 4 personas), y se guarda **fuera de GitHub**, con la fecha en el nombre.

| Se respalda | No se respalda con esto |
|---|---|
| Código, migraciones, contenido, pruebas y documentación, con todo su historial | Los datos de la base de Supabase en la nube (cuentas, organizaciones y evaluaciones) |
| Ramas y etiquetas (`v1.0`) | Los archivos de evidencia del bucket `evidencias` |
| | `.env.local` y los secretos, que no están en el repositorio |

Qué se puede reconstruir sin respaldo de datos: el esquema (con las migraciones) y el contenido de las normas (con `npm run content:import`). Las evaluaciones y las evidencias que se creen en la nube no se recuperan con el bundle. `POR VERIFICAR`: el procedimiento para respaldar los datos de la nube, por ejemplo un volcado con la CLI de Supabase.

## 2. Procedimiento

Lo ejecuta una persona con el repositorio completo y actualizado. Los comandos son para Git Bash o una terminal de Linux o macOS.

**Paso 1. Actualizar el repositorio y anotar el punto exacto.**

```bash
git fetch --all --tags --prune
git switch main && git pull --ff-only
git rev-parse HEAD            # anotar este commit en la sección 3
git status --short            # debe estar vacío
```

**Paso 2. Crear el bundle con la fecha en el nombre.** El archivo se crea **fuera** de la carpeta del repositorio, para que no se confunda con el código ni se suba por error.

```bash
git bundle create ../respaldo-iso-guia-29110-AAAA-MM-DD.bundle --all
```

Sustituir `AAAA-MM-DD` por la fecha real.

**Paso 3. Verificar que el bundle es íntegro.**

```bash
git bundle verify ../respaldo-iso-guia-29110-AAAA-MM-DD.bundle
```

El resultado debe indicar que el bundle está correcto. Si no lo indica, el respaldo no sirve: repetir desde el paso 1.

**Paso 4. Calcular la huella (SHA-256)** para poder comprobar más tarde que el archivo no cambió.

- Linux o macOS: `sha256sum ../respaldo-iso-guia-29110-AAAA-MM-DD.bundle`
- Windows (PowerShell o cmd): `certutil -hashfile ..\respaldo-iso-guia-29110-AAAA-MM-DD.bundle SHA256`

**Paso 5. Guardarlo fuera de GitHub.** Copiar el archivo a un medio que no dependa de GitHub, por ejemplo una memoria USB o un almacenamiento personal en la nube de la persona responsable. No se sube al repositorio ni se comparte públicamente. `POR DECIDIR`: dónde se guardará.

**Paso 6. Probar que se puede restaurar.** En una carpeta vacía y distinta del repositorio:

```bash
git clone respaldo-iso-guia-29110-AAAA-MM-DD.bundle prueba-restauracion
cd prueba-restauracion
git log --oneline -3
git shortlog -sne --all
```

Comprobar que el último commit coincide con el anotado en el paso 1 y que aparecen las 4 personas. Después se puede borrar la carpeta `prueba-restauracion`.

## 3. Registro de respaldos

Una fila por cada respaldo realmente hecho. **No se ha registrado ninguno todavía.**

| N.º | Fecha | Commit respaldado | Etiqueta | Archivo | Tamaño | SHA-256 | Dónde se guardó | ¿Se verificó y se probó la restauración? | Quién |
|---|---|---|---|---|---|---|---|---|---|
| 1 | POR COMPLETAR | | | | | | | | |

## 4. Cuándo respaldar

| Momento | Motivo |
|---|---|
| Después de la última fusión a `main` y de crear la etiqueta `v1.0` | Es la versión que se entrega. Va **después** del congelamiento de código que fijó el plan (martes 8 de diciembre, 18:00) y de las últimas fusiones pendientes (por ejemplo SAR-06) |
| `POR DECIDIR`: un respaldo intermedio mientras se cierran las tareas que faltan | Cubre el riesgo de perder trabajo. El congelamiento del 8 de diciembre ya pasó sin que se hiciera ninguno |

La etiqueta y su procedimiento están en `docs/evidencias/14-configuracion.md`, sección 4.
