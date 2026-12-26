import { Progress } from "@/progress/Progress";
import { Footer } from "@/ui/Footer";
import { Header } from "@/ui/Header";
import { Opening } from "@/ui/Opening";
import { about } from "@/words/about";
import { en } from "@/words/en";
import { vi } from "@/words/vi";

export const generateMetadata = about("/progress", { en: en.progress.title, vi: vi.progress.title }, { en: en.progress.line, vi: vi.progress.line });

export default function Page() {
  return (
    <>
      <Opening />
      <Header />
      <Progress />
      <Footer />
    </>
  );
}
