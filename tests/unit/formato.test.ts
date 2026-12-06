import { afterEach, describe, expect, it } from "vitest";
import { formatearFecha } from "@/components/ui/formato";

const zonaOriginal = process.env.TZ;
afterEach(() => {
  process.env.TZ = zonaOriginal;
});

describe("formatearFecha", () => {
  it("usa el formato de la guía de diseño: «06 dic 2026»", () => {
    expect(formatearFecha("2026-12-06")).toBe("06 dic 2026");
    expect(formatearFecha("2025-01-31")).toBe("31 ene 2025");
  });

  it("no retrocede un día en la hora de Ecuador (UTC−5)", () => {
    process.env.TZ = "America/Guayaquil";
    expect(formatearFecha("2026-12-06")).toBe("06 dic 2026");
  });

  it("acepta fechas con hora y usa solo el día", () => {
    expect(formatearFecha("2026-12-06T23:30:00Z")).toBe("06 dic 2026");
  });
});
