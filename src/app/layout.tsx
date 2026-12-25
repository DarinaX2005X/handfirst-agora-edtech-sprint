import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { en } from "@/words/en";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: `${en.name}: ${en.tagline}`, template: `%s, ${en.name}` },
  description: en.hero.line,
  // Emergency numbers are only text here: a tap must never dial one by accident.
  formatDetection: { telephone: false },
};

export const viewport: Viewport = { themeColor: "#15907f" };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        {/* The first thing a visitor sees should not have to wait for the styles. */}
        <link rel="preload" as="image" href="/hands.webp" fetchPriority="high" />
        {children}
      </body>
    </html>
  );
}
