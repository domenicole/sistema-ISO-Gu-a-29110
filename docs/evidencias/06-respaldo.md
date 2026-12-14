# Evidencia 06 · Respaldo del repositorio

| Campo | Valor |
|---|---|
| Proyecto | ISO-Guía 29110 |
| Proceso y actividad | Gestión del proyecto (GP), actividad GP.2: ejecución del plan |
| Producto de trabajo | Respaldo del repositorio del proyecto |
| Responsable | Doménica (LT) |
| Estado | **Respaldo intermedio (13 de diciembre) y respaldo de la entrega (14 de diciembre de 2026) hechos** |

> **Uso de IA.** Este borrador lo redactó Claude Code (IA). El procedimiento usa comandos estándar de Git. Cada fila de la sección 3 se completa con datos reales. Los dos respaldos de la sección 3 los ejecutó Claude Code a pedido de Doménica, en su equipo.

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

Una fila por cada respaldo realmente hecho.

| N.º | Fecha | Commit respaldado | Etiqueta | Archivo | Tamaño | SHA-256 | Dónde se guardó | ¿Se verificó y se probó la restauración? | Quién |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 2026-12-13 | `3a43e32` | Ninguna (intermedio) | `respaldo-iso-guia-29110-2026-12-13-previo.bundle` | 6 633 312 bytes | `d5549a64f0e4bdff9b150e63f1e4566506c427c8279adad8f7ee31967a494a8d` | Disco del equipo de Doménica, fuera del repositorio. `POR COMPLETAR`: copia en otro medio | Sí: `git bundle verify` correcto; al clonarlo, el último commit es `3a43e32` y aparecen las 4 personas | Claude Code, a pedido de Doménica |
| 2 | 2026-12-14 | `2782dba` | `v1.0` | `respaldo-iso-guia-29110-2026-12-14.bundle` | 10 603 754 bytes | `0e3d47bb7dd721b50429d6bb1c17c964757c70e8c92fa6c09b018b4b6c73839e` | Disco del equipo de Doménica, fuera del repositorio. `POR COMPLETAR`: copia en otro medio | Sí: `git bundle verify` correcto; al clonarlo, el último commit es `2782dba`, existe `v1.0` y aparecen las 4 personas | Claude Code, a pedido de Doménica |

## 4. Cuándo respaldar

| Momento | Motivo |
|---|---|
| Después de la última fusión a `main` y de crear la etiqueta `v1.0` | Es la versión que se entrega. Va **después** del congelamiento de código que fijó el plan (martes 8 de diciembre, 18:00) y de las últimas fusiones. Hecho el 14 de diciembre (sección 3, fila 2) |
| Un respaldo intermedio mientras se cerraban las tareas | Cubre el riesgo de perder trabajo. Se hizo el 13 de diciembre (sección 3, fila 1) |

La etiqueta y su procedimiento están en `docs/evidencias/14-configuracion.md`, sección 4.
