import type { MetadataRoute } from "next";
import { CLASSES_OPEN, lessonAt } from "@/data/open";
import { SITE } from "@/data/site";
import { LESSONS } from "@/lessons/all";
import { at } from "@/words/address";

/** The pages for search engines, each with its address in the other language. Pages that lead to people are not here. */
export default function sitemap(): MetadataRoute.Sitemap {
  const lessons = LESSONS.flatMap((l) => lessonAt(l.id) ?? []);
  return ["/", ...lessons, "/call", "/game", "/progress", ...(CLASSES_OPEN ? ["/together", "/together/round", "/trainers"] : []), "/licences"].flatMap((path) => {
    const languages = { en: SITE + at("en", path), vi: SITE + at("vi", path) };
    return [languages.en, languages.vi].map((url) => ({ url, alternates: { languages } }));
  });
}
