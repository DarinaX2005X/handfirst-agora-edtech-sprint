import type { Metadata } from "next";
import { LessonScreen } from "@/lesson/Lesson";
import { defibrillator } from "@/lessons/defibrillator";

export const metadata: Metadata = {
  title: defibrillator.title.en,
  description: defibrillator.steps[0].line.en,
};

export default function Page() {
  return <LessonScreen lesson={defibrillator} />;
}
