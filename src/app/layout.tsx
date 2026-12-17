import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Source_Code_Pro } from "next/font/google";
import { StoreProvider } from "@/context/StoreContext";
import "./globals.css";

// Fuentes de la marca.
// next/font las descarga y las sirve desde el propio proyecto.
const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
});

const sourceCode = Source_Code_Pro({
  variable: "--font-source-code",
  subsets: ["latin"],
  weight: ["500"],
});

export const metadata: Metadata = {
  title: "NexaMarket — Tienda omnicanal",
  description: "Catálogo particular (B2C) y empresarial (B2B) de NexaMarket.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      className={`${plusJakarta.variable} ${sourceCode.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-surface text-on-surface">
        {/* El provider guarda el estado de la tienda para toda la app */}
        <StoreProvider>{children}</StoreProvider>
      </body>
    </html>
  );
}
