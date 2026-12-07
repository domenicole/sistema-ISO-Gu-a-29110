// Reporte de una evaluación en PDF (M6, RF-13), dibujado con @react-pdf/renderer en el
// servidor. La fuente Helvetica incluida usa WinAnsi: muestra tildes, «ñ», «« »» y «·»;
// por eso no se usan símbolos fuera de ese conjunto (p. ej. «−» o «≥»).
import "server-only";
import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { formatearPorcentaje } from "@/components/tablero/estado";
import { formatearFecha } from "@/components/ui/formato";
import { sinAccion } from "@/domain/brechas";
import { ETIQUETA_VALOR } from "@/domain/evaluaciones";
import type { Reporte } from "@/services/reportes";

const COLOR = { texto: "#263445", suave: "#5f6f86", borde: "#cbd5e1", fondo: "#f1f5f9", marca: "#245b9e" };

const estilos = StyleSheet.create({
  pagina: { padding: 36, paddingBottom: 48, fontFamily: "Helvetica", fontSize: 9, color: COLOR.texto },
  titulo: { fontSize: 16, fontFamily: "Helvetica-Bold", color: COLOR.marca, marginBottom: 4 },
  subtitulo: { fontSize: 11, marginBottom: 12 },
  seccion: { fontSize: 12, fontFamily: "Helvetica-Bold", marginTop: 14, marginBottom: 6 },
  datos: { flexDirection: "row", flexWrap: "wrap", borderTop: `1 solid ${COLOR.borde}` },
  dato: { width: "50%", paddingVertical: 4, paddingRight: 8, borderBottom: `1 solid ${COLOR.borde}` },
  etiqueta: { color: COLOR.suave, fontSize: 8 },
  fila: { flexDirection: "row", borderBottom: `1 solid ${COLOR.borde}` },
  cabecera: { flexDirection: "row", backgroundColor: COLOR.fondo, fontFamily: "Helvetica-Bold" },
  celda: { padding: 3 },
  aviso: { marginTop: 6, color: COLOR.suave },
  pie: { position: "absolute", bottom: 20, left: 36, right: 36, fontSize: 8, color: COLOR.suave, textAlign: "center" },
});

interface Columna<T> {
  titulo: string;
  ancho: string;
  valor: (fila: T) => string;
}

/** Tabla simple: la cabecera se repite en cada página y las filas no se parten. */
function Tabla<T>({ columnas, filas }: { columnas: Columna<T>[]; filas: T[] }) {
  return (
    <View>
      <View style={estilos.cabecera} fixed>
        {columnas.map((c) => (
          <Text key={c.titulo} style={[estilos.celda, { width: c.ancho }]}>
            {c.titulo}
          </Text>
        ))}
      </View>
      {filas.map((fila, i) => (
        <View key={i} style={estilos.fila} wrap={false}>
          {columnas.map((c) => (
            <Text key={c.titulo} style={[estilos.celda, { width: c.ancho }]}>
              {c.valor(fila)}
            </Text>
          ))}
        </View>
      ))}
    </View>
  );
}

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <View style={estilos.dato}>
      <Text style={estilos.etiqueta}>{etiqueta}</Text>
      <Text>{valor}</Text>
    </View>
  );
}

const fecha = (iso: string | null) => (iso ? formatearFecha(iso) : "");

/** Documento PDF del reporte. Se convierte a bytes con renderToBuffer en la ruta. */
export function documentoReporte(reporte: Reporte) {
  const { resultado: r, evaluacion, norma } = reporte;
  return (
    <Document
      title={`Reporte ${norma.codigo} · ${reporte.organizacion}`}
      author={evaluacion.evaluador ?? undefined}
      language="es"
    >
      <Page size="A4" orientation="landscape" style={estilos.pagina}>
        <Text style={estilos.titulo}>Reporte de evaluación</Text>
        <Text style={estilos.subtitulo}>
          {norma.codigo} · {norma.titulo} ({norma.edicion})
        </Text>

        <View style={estilos.datos}>
          <Dato etiqueta="Organización" valor={reporte.organizacion} />
          <Dato etiqueta="Fecha de la evaluación" valor={formatearFecha(evaluacion.fecha)} />
          <Dato etiqueta="Responsable (evaluador)" valor={evaluacion.evaluador ?? "Sin registrar"} />
          <Dato etiqueta="Situación" valor={evaluacion.cerrada ? "Cerrada" : "Abierta"} />
          <Dato etiqueta="Cumplimiento" valor={formatearPorcentaje(r.porcentaje)} />
          <Dato etiqueta="Estado" valor={r.estado} />
          <Dato
            etiqueta="Respuestas"
            valor={`C ${r.c} · P ${r.p} · NC ${r.nc} · NA ${r.na} · Sin responder ${r.sinResponder}`}
          />
          <Dato
            etiqueta="Generado el"
            valor={new Date(reporte.generadoEl).toLocaleString("es-EC", { timeZone: "America/Guayaquil" })}
          />
        </View>
        <Text style={estilos.aviso}>
          Cumplimiento = (C + 0,5 × P) / (T - NA) × 100.
          {reporte.cumpleSinEvidencia > 0
            ? ` Atención: ítems «Cumple» sin evidencia: ${reporte.cumpleSinEvidencia}.`
            : ""}
        </Text>

        <Text style={estilos.seccion}>Avance por proceso</Text>
        <Tabla
          columnas={[
            { titulo: "Proceso", ancho: "60%", valor: (p) => p.proceso },
            { titulo: "Cumplimiento", ancho: "20%", valor: (p) => formatearPorcentaje(p.resultado.porcentaje) },
            { titulo: "Estado", ancho: "20%", valor: (p) => p.resultado.estado },
          ]}
          filas={reporte.procesos}
        />

        <Text style={estilos.seccion}>Brechas pendientes ({reporte.brechas.length})</Text>
        {reporte.brechas.length === 0 ? (
          <Text>No hay ítems «No cumple» ni «Cumple parcialmente».</Text>
        ) : (
          <Tabla
            columnas={[
              { titulo: "Ítem", ancho: "8%", valor: (b) => b.item.codigo },
              { titulo: "Enunciado", ancho: "34%", valor: (b) => b.item.enunciado },
              { titulo: "Respuesta", ancho: "13%", valor: (b) => ETIQUETA_VALOR[b.valor] },
              { titulo: "Responsable", ancho: "13%", valor: (b) => b.responsable || "Sin asignar" },
              {
                titulo: "Acción de mejora",
                ancho: "32%",
                valor: (b) => (sinAccion(b) ? "SIN ACCIÓN DE MEJORA" : b.accionMejora),
              },
            ]}
            filas={reporte.brechas}
          />
        )}

        <Text style={estilos.seccion} break>
          Respuestas y evidencias
        </Text>
        <Tabla
          columnas={[
            { titulo: "Ítem", ancho: "7%", valor: (f) => f.codigo },
            { titulo: "Enunciado", ancho: "25%", valor: (f) => f.enunciado },
            { titulo: "Respuesta", ancho: "11%", valor: (f) => f.respuesta },
            { titulo: "Responsable", ancho: "11%", valor: (f) => f.responsable },
            { titulo: "Fecha", ancho: "8%", valor: (f) => fecha(f.fecha) },
            { titulo: "Observación", ancho: "13%", valor: (f) => f.observacion },
            { titulo: "Acción de mejora", ancho: "12%", valor: (f) => f.accionMejora },
            { titulo: "Evidencias", ancho: "13%", valor: (f) => f.evidencias.join("\n") },
          ]}
          filas={reporte.respuestas}
        />

        <Text
          style={estilos.pie}
          fixed
          render={({ pageNumber, totalPages }) =>
            `${reporte.organizacion} · ${norma.codigo} · Página ${pageNumber} de ${totalPages}`
          }
        />
      </Page>
    </Document>
  );
}
