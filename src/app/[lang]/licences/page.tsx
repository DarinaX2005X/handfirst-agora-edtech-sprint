import { Footer } from "@/ui/Footer";
import { Header } from "@/ui/Header";
import { Licences } from "@/ui/Licences";
import { Opening } from "@/ui/Opening";
import { about } from "@/words/about";
import { en } from "@/words/en";
import { vi } from "@/words/vi";

export const generateMetadata = about("/licences", { en: en.licences.title, vi: vi.licences.title }, { en: en.licences.line, vi: vi.licences.line });

export default function Page() {
  return (
    <>
      <Opening />
      <Header />
      <Licences />
      <Footer />
    </>
  );
}
