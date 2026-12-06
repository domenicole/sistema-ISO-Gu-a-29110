import Form from "next/form";
import Link from "next/link";
import { estilosBoton } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/**
 * Buscador por palabra clave. Es un formulario GET hacia /biblioteca?q=…:
 * la búsqueda queda en la URL (se puede compartir) y funciona sin JavaScript.
 */
export function Buscador({ consulta }: { consulta: string }) {
  return (
    <Form action="/biblioteca" role="search" aria-label="Buscar normas" className="flex flex-wrap items-end gap-3">
      <div className="min-w-64 flex-1">
        <Input
          etiqueta="Buscar por palabra clave"
          ayuda="Busca en código, título, propósito, introducción e ítems. No distingue tildes ni mayúsculas."
          name="q"
          type="search"
          defaultValue={consulta}
          maxLength={100}
        />
      </div>
      <button type="submit" className={estilosBoton("primario")}>
        Buscar
      </button>
      {consulta ? (
        <Link href="/biblioteca" className={estilosBoton("secundario")}>
          Ver índice completo
        </Link>
      ) : null}
    </Form>
  );
}
