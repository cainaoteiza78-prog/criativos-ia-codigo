import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Shell } from "@/components/Shell";


export const metadata: Metadata = {
  title: "Criativos Demo",
  description: "Geração e gestão de criativos de anúncio",
  manifest: "/manifest.webmanifest",
};
export const viewport: Viewport = { themeColor: "#0b0e12", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body className="antialiased">
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
