import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { en } from "@/words/en";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: `${en.name}: ${en.tagline}`, template: `%s, ${en.name}` },
  description: en.hero.line,
};

export const viewport: Viewport = { themeColor: "#15907f" };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
