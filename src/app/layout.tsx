import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

import SessionWrapper from "@/components/sessionwrapper/SessionWrapper"; // ✅ IMPORTAR SessionWrapper
import NavbarClient from "@/components/navbar/NavbarClient";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Front RFID - Gestión de Activos con RFID",
  description:
    "Plataforma avanzada para la gestión de activos utilizando tecnología RFID. Optimiza el seguimiento y control de tus recursos con nuestra solución intuitiva y eficiente.",   
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className="h-full">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {/* ✅ Usar SessionWrapper en lugar de SessionProvider directamente */}
        <SessionWrapper>
          <NavbarClient />
          {children}
        </SessionWrapper>
      </body>
    </html>
  );
}