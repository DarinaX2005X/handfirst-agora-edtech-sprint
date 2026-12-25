import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { sign, text } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "Handfirst: learn first aid with your own hands",
  description: "Handfirst teaches first aid step by step in the browser, and a 3D simulator lets you use what you have learned.",
};

export const viewport: Viewport = { themeColor: "#f9ad8d", width: "device-width", initialScale: 1 };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${sign.variable} ${text.variable}`}>
      <body>{children}</body>
    </html>
  );
}
