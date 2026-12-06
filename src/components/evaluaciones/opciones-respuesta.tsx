"use client";

import { useOptimistic, useState } from "react";
import { ETIQUETA_VALOR, VALORES, type ValorRespuesta } from "@/domain/evaluaciones";
import { accionResponder } from "./acciones";

const BASE =
  "inline-flex h-10 items-center gap-1.5 rounded px-3 text-label-lg whitespace-nowrap transition-colors duration-120 ease-state-change";
const SIN_MARCAR = "border border-border-strong bg-surface text-on-surface hover:bg-surface-subtle";
/** Opción marcada: color de su significado, borde grueso y ✓, para no depender solo del color. */
const MARCADA: Record<ValorRespuesta, string> = {
  C: "border-2 border-success bg-success-container text-on-success-container",
  P: "border-2 border-warning bg-warning-container text-on-warning-container",
  NC: "border-2 border-danger bg-danger-container text-on-danger-container",
  NA: "border-2 border-neutral bg-neutral-container text-on-neutral-container",
};

/**
 * Las cuatro opciones de un ítem (RF-07). Cada botón guarda al hacer clic (RNF-01):
 * se marca al instante y, si la base lo rechaza, vuelve al valor guardado con un aviso.
 */
export function OpcionesRespuesta({
  evaluacionId,
  itemId,
  codigo,
  valor,
}: {
  evaluacionId: string;
  itemId: string;
  codigo: string;
  valor?: ValorRespuesta;
}) {
  const [marcado, marcar] = useOptimistic(valor);
  const [error, setError] = useState<string | null>(null);

  async function responder(datos: FormData) {
    marcar(datos.get("valor") as ValorRespuesta);
    setError(await accionResponder(datos));
  }

  return (
    <form action={responder} className="flex flex-col gap-2">
      <input type="hidden" name="evaluacionId" value={evaluacionId} />
      <input type="hidden" name="itemId" value={itemId} />
      <fieldset className="flex flex-wrap gap-2">
        <legend className="sr-only">Respuesta del ítem {codigo}</legend>
        {VALORES.map((opcion) => (
          <button
            key={opcion}
            type="submit"
            name="valor"
            value={opcion}
            aria-pressed={marcado === opcion}
            className={`${BASE} ${marcado === opcion ? MARCADA[opcion] : SIN_MARCAR}`}
          >
            {marcado === opcion ? <span aria-hidden="true">✓</span> : null}
            {ETIQUETA_VALOR[opcion]}
          </button>
        ))}
      </fieldset>
      {/* Siempre presente para que los lectores de pantalla anuncien el mensaje. */}
      <p role="alert" className="text-body-sm text-on-danger-container empty:hidden">
        {error}
      </p>
    </form>
  );
}
