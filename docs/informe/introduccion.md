# Introducción

## Contexto

La mayoría de las normas internacionales de ingeniería de software y de sistemas son difíciles de aplicar en organizaciones pequeñas, que no tienen el personal, el presupuesto ni el tiempo para montar procesos complejos. La familia ISO/IEC 29110 responde a ese problema. Define a la entidad muy pequeña (VSE, *very small entity*) como una empresa, organización, departamento o proyecto de hasta 25 personas, y le ofrece perfiles, guías y documentos de evaluación hechos a su medida (ISO/IEC, 2024).

Este proyecto trabaja con 14 partes de la familia, repartidas en cuatro grupos: visión general, perfiles, evaluación y certificación, y guías de gestión e ingeniería. Para una VSE que quiere adoptarla, el primer obstáculo es orientarse: saber qué dice cada parte, cuál le corresponde, dónde conseguir el documento oficial y cuánto le falta para cumplirlo.

## Problema

Una VSE que quiere aplicar ISO/IEC 29110 no tiene un lugar único donde:

- entender cada parte de la familia y cómo se relacionan entre sí;
- llegar al documento oficial sabiendo si es gratuito o de pago;
- comprobar, tarea por tarea, qué cumple y qué no, con evidencias;
- ver su avance en el tiempo y entregarlo en un reporte.

## Objetivos

**Objetivo general.** Desarrollar una aplicación web que ayude a una VSE a conocer la familia ISO/IEC 29110, acceder a sus documentos oficiales, autoevaluarse con listas de verificación y seguir su estado de aplicación.

**Objetivos específicos.**

1. Presentar las 14 partes de la familia como un libro digital, con un índice, un buscador, un mapa de relaciones y una ficha propia de cada parte, redactada con fuentes citadas (módulos M1 y M2).
2. Dar acceso al documento oficial de cada parte respetando los derechos de autor (M3).
3. Permitir autoevaluar organizaciones con listas de verificación por proceso, actividad y tarea, con evidencias (M4).
4. Calcular el porcentaje de cumplimiento y el estado de aplicación, y mostrarlos en un tablero con brechas, historial y reportes (M5 y M6).
5. Administrar el contenido y las cuentas por rol, de modo que otras familias de normas se registren sin cambiar el código (M7).
6. Gestionar el propio proyecto con el Perfil Básico de ISO/IEC 29110 y entregar sus productos de trabajo como evidencia.

## Alcance

El sistema está dirigido a evaluadores y responsables de VSE, con tres roles: administrador, evaluador y consultor. No certifica organizaciones, no guarda ni distribuye el texto de las normas y no tiene registro público de cuentas. Los requisitos completos están en el capítulo de requisitos.

## Estructura del informe

| Capítulo | Contenido |
|---|---|
| Introducción | Contexto, problema, objetivos y alcance |
| Requisitos | Módulos, requisitos funcionales y no funcionales, restricciones y cálculo del cumplimiento |
| Arquitectura | Capas, componentes y despliegue |
| Modelo de datos | Diagrama entidad-relación y cambios sobre el modelo de la guía |
| Justificación tecnológica | Por qué se eligió cada herramienta |
| Pruebas | Estrategia, resultados y defectos |

Las evidencias del Perfil Básico (plan, actas, especificación, diseño, trazabilidad, pruebas, mantenimiento y aceptación) se entregan en una carpeta aparte.

## Referencias

ISO/IEC. (2024). *Systems and software engineering — Lifecycle profiles for very small entities (VSEs) — Part 1-1: Overview* (ISO/IEC 29110-1-1:2024). Vista previa pública del editor VDE Verlag. Consultado el 6 de diciembre de 2026.
