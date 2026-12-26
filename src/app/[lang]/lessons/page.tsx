import { lessonAt } from "@/data/open";
import { type Card, SHELF } from "@/data/shelf";
import { LESSONS } from "@/lessons/all";
import { minutes } from "@/lessons/minutes";
import { Shelf } from "@/shelf/Shelf";
import { Footer } from "@/ui/Footer";
import { Opening } from "@/ui/Opening";
import { about } from "@/words/about";
import { en } from "@/words/en";
import { vi } from "@/words/vi";

export const generateMetadata = about("/lessons", { en: en.shelf.title, vi: vi.shelf.title }, { en: en.shelf.line, vi: vi.shelf.line });

/** What the cards need of the lessons is taken out here, so that their long texts do not travel to this page. */
const CARDS: Card[] = SHELF.flatMap((id) => {
  const lesson = LESSONS.find((l) => l.id === id);
  const href = lessonAt(id);
  return lesson && href ? [{ id, href, minutes: minutes(lesson), steps: lesson.steps.map(({ id, name, picture }) => ({ id, name: { en: name.en, vi: name.vi }, picture })) }] : [];
});

export default function Page() {
  return (
    <>
      <Opening />
      <Shelf cards={CARDS} />
      <Footer />
    </>
  );
}
