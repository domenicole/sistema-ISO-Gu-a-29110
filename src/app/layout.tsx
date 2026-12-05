import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ISO-Guía 29110",
  description:
    "Biblioteca, listas de verificación y tablero de estado de la familia ISO/IEC 29110.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className="h-full antialiased">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
