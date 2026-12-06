import { estilosBoton } from "@/components/ui/button";
import { Badge, type TonoBadge } from "@/components/ui/badge";
import { EnlaceExterno } from "@/components/ui/enlace-externo";
import { formatearFecha } from "@/components/ui/formato";
import { Icono } from "@/components/ui/icono";
import type { Norma } from "@/domain/contenido";

const TIPOS_ACCESO: Record<NonNullable<Norma["tipoAcceso"]>, { texto: string; tono: TonoBadge }> = {
  gratuito: { texto: "Gratuito", tono: "exito" },
  pago: { texto: "De pago", tono: "advertencia" },
  institucional: { texto: "Institucional", tono: "info" },
};

/**
 * Acceso al documento oficial (M3, RF-04). Abre el enlace oficial en una pestaña
 * nueva con su tipo de acceso. Sin enlace verificado no se inventa uno: se indica.
 */
export function AccesoNorma({ norma }: { norma: Norma }) {
  if (!norma.enlaceOficial) {
    return (
      <p className="flex flex-wrap items-center gap-2 text-body-sm text-on-surface-subtle">
        <Badge tono="neutral">Por verificar</Badge>
        El enlace al documento oficial todavía no se ha verificado.
      </p>
    );
  }

  const tipo = norma.tipoAcceso ? TIPOS_ACCESO[norma.tipoAcceso] : null;
  return (
    <div className="flex flex-col items-start gap-2">
      <EnlaceExterno href={norma.enlaceOficial} className={estilosBoton("primario")}>
        <Icono nombre="external-link" />
        Descargar o consultar norma
      </EnlaceExterno>
      <p className="flex flex-wrap items-center gap-2 text-body-sm text-secondary-text">
        {tipo ? <Badge tono={tipo.tono}>{tipo.texto}</Badge> : null}
        {norma.enlaceVerificadoEl ? `Enlace verificado el ${formatearFecha(norma.enlaceVerificadoEl)}` : null}
      </p>
    </div>
  );
}
