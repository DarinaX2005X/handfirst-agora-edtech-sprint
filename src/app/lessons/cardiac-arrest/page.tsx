import type { Metadata } from "next";
import { LessonScreen } from "@/lesson/Lesson";
import { cardiacArrest } from "@/lessons/cardiac-arrest";

export const metadata: Metadata = {
  title: cardiacArrest.title.en,
  description: cardiacArrest.steps[0].line.en,
};

export default function Page() {
  return <LessonScreen lesson={cardiacArrest} />;
}
