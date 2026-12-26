import type { Metadata } from "next";
import { at, type Lang, langOf } from "./address";
import { en } from "./en";
import { vi } from "./vi";

type Text = { en: string; vi: string };
type Page = { params: Promise<{ lang: string }> };

/**
 * What the tab, a search engine and a link in a chat show of a page, in its language.
 * Written in the page: export const generateMetadata = about("/call", title, description);
 * A page whose address leads to people has no address here (null), so that nothing passes it on.
 */
export function about(path: string | null, title: Text, description?: Text, more?: Metadata) {
  return async ({ params }: Page): Promise<Metadata> => {
    const lang = langOf(`/${(await params).lang}`);
    const words = { title: title[lang], description: description?.[lang] };
    const url = path === null ? undefined : at(lang, path);
    return {
      ...words,
      alternates: path === null ? undefined : { canonical: url, languages: { en: at("en", path), vi: at("vi", path), "x-default": at("en", path) } },
      openGraph: { type: "website", siteName: en.name, locale: lang === "vi" ? "vi_VN" : "en_GB", url, images: [preview(lang)], ...words },
      twitter: { card: "summary_large_image", images: [preview(lang)], ...words },
      // Read when the language is switched without loading the page: see SpeaksByAddress.
      other: { "title-en": tab(title.en), "title-vi": tab(title.vi) },
      ...more,
    };
  };
}

const tab = (title: string) => `${title}, ${en.name}`;
const preview = (lang: Lang) => ({ url: `/preview-${lang}.jpg`, width: 1200, height: 630, alt: (lang === "vi" ? vi : en).hero.scene });

/** The first page carries the name itself. */
export async function aboutHome(page: Page): Promise<Metadata> {
  const name = { en: `${en.name}: ${en.tagline}`, vi: `${vi.name}: ${vi.tagline}` };
  const made = await about("/", name, { en: en.hero.line, vi: vi.hero.line })(page);
  return { ...made, title: { absolute: name[langOf(`/${(await page.params).lang}`)] }, other: { "title-en": name.en, "title-vi": name.vi } };
}
