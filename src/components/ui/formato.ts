// Formatos de presentación según la guía de diseño: fechas «05 dic 2026».

const FECHA = new Intl.DateTimeFormat("es", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });

/**
 * «2026-12-06» → «06 dic 2026». Se formatea en UTC: una fecha sin hora es un día
 * del calendario, y en la hora de Ecuador (UTC−5) se mostraría el día anterior.
 */
export function formatearFecha(iso: string): string {
  return FECHA.format(new Date(`${iso.slice(0, 10)}T00:00:00Z`)).replace(".", "");
}
