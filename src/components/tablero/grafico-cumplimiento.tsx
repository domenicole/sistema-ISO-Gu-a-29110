"use client";

// Gráfico de barras del cumplimiento (RF-11). Para lectores de pantalla queda oculto: la
// misma información está en la tabla que lo acompaña (RNF-07). Cada barra lleva escrito su
// porcentaje y su estado, así que no depende solo del color; las líneas de 40 y 80 % marcan
// los cambios de estado. Los colores salen de las variables del tema (claro y oscuro).
import { Bar, BarChart, CartesianGrid, Cell, LabelList, XAxis, YAxis } from "recharts";
import type { EstadoAplicacion } from "@/domain/cumplimiento";

export interface BarraCumplimiento {
  nombre: string;
  porcentaje: number;
  estado: EstadoAplicacion;
  /** Texto junto a la barra, p. ej. «62,5 % · En progreso». */
  etiqueta: string;
}

const COLOR: Record<EstadoAplicacion, string> = {
  "No iniciado": "var(--neutral)",
  "En inicio": "var(--danger)",
  "En progreso": "var(--warning)",
  "Casi conforme": "var(--corporate)",
  Conforme: "var(--success)",
};

const ALTO_BARRA = 40;

export function GraficoCumplimiento({ titulo, barras }: { titulo: string; barras: BarraCumplimiento[] }) {
  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="text-label-md text-secondary-text">
        {titulo}. Los mismos datos están en la tabla.
      </figcaption>
      <div aria-hidden="true" className="text-body-sm">
        <BarChart
          layout="vertical"
          data={barras}
          responsive
          accessibilityLayer={false}
          style={{ width: "100%", height: ALTO_BARRA * barras.length + 48 }}
          margin={{ top: 8, right: 160, bottom: 8, left: 8 }}
        >
          <CartesianGrid horizontal={false} stroke="var(--border-strong)" strokeDasharray="4 4" />
          <XAxis
            type="number"
            domain={[0, 100]}
            ticks={[0, 40, 80, 100]}
            unit=" %"
            stroke="var(--border-strong)"
            tick={{ fill: "var(--secondary-text)" }}
          />
          <YAxis
            type="category"
            dataKey="nombre"
            width={170}
            stroke="var(--border-strong)"
            tick={{ fill: "var(--on-surface)" }}
          />
          <Bar dataKey="porcentaje" isAnimationActive={false} minPointSize={2}>
            {barras.map((barra) => (
              <Cell key={barra.nombre} fill={COLOR[barra.estado]} />
            ))}
            <LabelList dataKey="etiqueta" position="right" fill="var(--on-surface)" />
          </Bar>
        </BarChart>
      </div>
    </figure>
  );
}
