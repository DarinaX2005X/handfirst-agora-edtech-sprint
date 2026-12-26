import { notFound } from "next/navigation";
import { lessonAt } from "@/data/open";
import { LessonScreen } from "@/lesson/Lesson";
import { LESSONS } from "@/lessons/all";
import { about } from "@/words/about";

type Params = { slug: string; lang: string };

const OPEN = LESSONS.filter((l) => lessonAt(l.id) === `/lessons/${l.slug}`);
const lessonOf = (slug: string) => OPEN.find((l) => l.slug === slug) ?? notFound();

export const dynamicParams = false;
export const generateStaticParams = () => OPEN.map(({ slug }) => ({ slug }));

export async function generateMetadata(page: { params: Promise<Params> }) {
  const lesson = lessonOf((await page.params).slug);
  return about(`/lessons/${lesson.slug}`, lesson.title, lesson.able ?? lesson.steps[0].line)(page);
}

export default async function Page({ params }: { params: Promise<Params> }) {
  return <LessonScreen lesson={lessonOf((await params).slug)} />;
}
