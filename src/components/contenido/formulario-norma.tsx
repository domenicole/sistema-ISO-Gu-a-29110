"use client";

import { useActionState, useId } from "react";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { Familia, Norma } from "@/domain/contenido";
import { fuentesATexto } from "@/domain/formularios-contenido";
import { accionCrearNorma, accionEditarNorma } from "./acciones";
import { PieFormulario } from "./pie-formulario";

const ACCESOS = [
  { valor: "gratuito", etiqueta: "Gratuito" },
  { valor: "pago", etiqueta: "De pago" },
  { valor: "institucional", etiqueta: "Institucional" },
];

/** Valores del formulario a partir de una norma guardada (las listas, como texto). */
function comoTexto(norma: Norma | undefined, familiaId: string) {
  return {
    familiaId: norma?.familiaId ?? familiaId,
    codigo: norma?.codigo ?? "",
    slug: norma?.slug ?? "",
    titulo: norma?.titulo ?? "",
    edicion: norma?.edicion ?? "",
    tipo: norma?.tipo ?? "",
    orden: String(norma?.orden ?? 0),
    proposito: norma?.proposito ?? "",
    introduccion: norma?.introduccion ?? "",
    audiencia: norma?.audiencia ?? "",
    perfiles: norma?.perfiles.join(", ") ?? "",
    contenidoPrincipal: norma?.contenidoPrincipal.join("\n") ?? "",
    fuentes: norma ? fuentesATexto(norma.fuentes) : "",
    enlaceOficial: norma?.enlaceOficial ?? "",
    tipoAcceso: norma?.tipoAcceso ?? "",
    enlaceVerificadoEl: norma?.enlaceVerificadoEl ?? "",
  };
}

/**
 * Alta (sin `norma`) o edición de los datos de una norma: ficha (M2) y acceso (M3).
 * Valida con las mismas reglas que el importador de JSON.
 */
export function FormularioNorma({
  norma,
  familias,
  familiaId = "",
  tipos,
  otras,
}: {
  norma?: Norma;
  familias: Familia[];
  familiaId?: string;
  /** Tipos ya usados, como sugerencias (el campo es texto libre). */
  tipos: string[];
  /** Normas que se pueden vincular. */
  otras: Norma[];
}) {
  const [estado, accion, pendiente] = useActionState(norma ? accionEditarNorma : accionCrearNorma, {});
  const idTipos = useId();
  const guardados = comoTexto(norma, familiaId);
  const valor = (campo: keyof typeof guardados) => String(estado.valores?.[campo] ?? guardados[campo]);
  const vinculadas = (estado.valores?.normasVinculadas as string[] | undefined) ?? norma?.normasVinculadas ?? [];
  const conocidas = new Set(otras.map((otra) => otra.slug));
  // Vínculos a normas que aún no existen: se conservan aunque no tengan casilla.
  const sinFicha = vinculadas.filter((slug) => !conocidas.has(slug));

  return (
    <form action={accion} className="flex flex-col gap-6">
      {norma ? <input type="hidden" name="id" value={norma.id} /> : null}

      <fieldset className="grid items-start gap-4 md:grid-cols-2">
        <legend className="mb-3 text-title-md text-on-surface">Identificación</legend>
        <Select
          key={valor("familiaId")}
          etiqueta="Familia"
          name="familiaId"
          required
          vacia="Elige una familia"
          opciones={familias.map((familia) => ({ valor: familia.id, etiqueta: `${familia.codigo} · ${familia.nombre}` }))}
          defaultValue={valor("familiaId")}
        />
        <Input etiqueta="Código" ayuda="Único, p. ej. ISO/IEC 25010:2023." name="codigo" required autoComplete="off" defaultValue={valor("codigo")} />
        <Input
          etiqueta="Slug"
          ayuda="Dirección de la ficha. Si lo dejas vacío se genera del código."
          name="slug"
          autoComplete="off"
          pattern="[a-z0-9]+(-[a-z0-9]+)*"
          defaultValue={valor("slug")}
        />
        <Input etiqueta="Título" name="titulo" required autoComplete="off" defaultValue={valor("titulo")} />
        <Input etiqueta="Edición" ayuda="Año o versión, p. ej. 2023." name="edicion" required autoComplete="off" defaultValue={valor("edicion")} />
        <Input
          etiqueta="Tipo"
          ayuda="Agrupa las normas en la biblioteca y el mapa (capítulo)."
          name="tipo"
          required
          autoComplete="off"
          list={idTipos}
          defaultValue={valor("tipo")}
        />
        <datalist id={idTipos}>
          {tipos.map((tipo) => (
            <option key={tipo} value={tipo} />
          ))}
        </datalist>
        <Input
          etiqueta="Orden"
          ayuda="Posición dentro de la familia; menor va antes."
          name="orden"
          type="number"
          min={0}
          step={1}
          required
          defaultValue={valor("orden")}
        />
      </fieldset>

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-3 text-title-md text-on-surface">Ficha</legend>
        <Textarea etiqueta="Propósito" name="proposito" required defaultValue={valor("proposito")} />
        <Textarea
          etiqueta="Introducción"
          ayuda="Separa los párrafos con una línea en blanco."
          name="introduccion"
          required
          rows={5}
          defaultValue={valor("introduccion")}
        />
        <div className="grid items-start gap-4 md:grid-cols-2">
          <Input etiqueta="Audiencia" name="audiencia" required autoComplete="off" defaultValue={valor("audiencia")} />
          <Input
            etiqueta="Perfiles"
            ayuda="Separados por comas. Vacío si no aplica."
            name="perfiles"
            autoComplete="off"
            defaultValue={valor("perfiles")}
          />
        </div>
        <Textarea
          etiqueta="Contenido principal"
          ayuda="Un elemento por línea."
          name="contenidoPrincipal"
          required
          rows={4}
          defaultValue={valor("contenidoPrincipal")}
        />
        <Textarea
          etiqueta="Fuentes consultadas"
          ayuda="Una por línea: «Cita» o «Cita | https://enlace»."
          name="fuentes"
          required
          rows={3}
          defaultValue={valor("fuentes")}
        />
      </fieldset>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-title-md text-on-surface">Normas vinculadas</legend>
        {otras.length === 0 && sinFicha.length === 0 ? (
          <p className="text-body-sm text-secondary-text">No hay otras normas registradas.</p>
        ) : null}
        <div className="grid gap-x-6 gap-y-2 md:grid-cols-2">
          {otras.map((otra) => (
            <label key={otra.slug} className="flex items-start gap-2 text-body-md text-on-surface">
              <input
                type="checkbox"
                name="normasVinculadas"
                value={otra.slug}
                defaultChecked={vinculadas.includes(otra.slug)}
                className="mt-1 size-4 accent-corporate"
              />
              <span>
                <span className="font-mono text-mono-sm text-corporate">{otra.codigo}</span> · {otra.titulo}
              </span>
            </label>
          ))}
        </div>
        {sinFicha.map((slug) => (
          <p key={slug} className="text-body-sm text-secondary-text">
            <input type="hidden" name="normasVinculadas" value={slug} />
            Se conserva el vínculo con «{slug}» (sin ficha todavía).
          </p>
        ))}
      </fieldset>

      <fieldset className="grid items-start gap-4 md:grid-cols-3">
        <legend className="mb-3 text-title-md text-on-surface">Acceso oficial</legend>
        <Input
          etiqueta="Enlace oficial"
          ayuda="Vacío mientras no esté verificado."
          name="enlaceOficial"
          type="url"
          autoComplete="off"
          defaultValue={valor("enlaceOficial")}
        />
        <Select
          key={valor("tipoAcceso")}
          etiqueta="Tipo de acceso"
          name="tipoAcceso"
          vacia="Por verificar"
          opciones={ACCESOS}
          defaultValue={valor("tipoAcceso")}
        />
        <Input etiqueta="Verificado el" name="enlaceVerificadoEl" type="date" defaultValue={valor("enlaceVerificadoEl")} />
      </fieldset>

      <PieFormulario estado={estado} pendiente={pendiente} texto={norma ? "Guardar norma" : "Crear norma"} />
    </form>
  );
}
