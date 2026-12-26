import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { SITE } from "@/data/site";
import { ComeBack } from "@/ui/ComeBack";
import { SpeaksByAddress } from "@/words";
import { type Lang, LANGS } from "@/words/address";
import { en } from "@/words/en";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: en.name, template: `%s, ${en.name}` },
  // Emergency numbers are only text here: a tap must never dial one by accident.
  formatDetection: { telephone: false },
};

export const viewport: Viewport = { themeColor: "#15907f" };

/** Both languages are built beforehand, so the server sends the right words at once. */
export const generateStaticParams = () => LANGS.map((lang) => ({ lang }));

export default async function Layout({ children, params }: { children: ReactNode; params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!LANGS.includes(lang as Lang)) notFound();
  return (
    <html data-scroll-behavior="smooth" lang={lang}>
      <body>
        {/* The first thing a visitor sees should not have to wait for the styles. */}
        <link rel="preload" as="image" href="/hands.webp" fetchPriority="high" />
        <SpeaksByAddress>
          <ComeBack />
          {children}
        </SpeaksByAddress>
      </body>
    </html>
  );
}
