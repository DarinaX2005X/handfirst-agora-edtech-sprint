import { Emergencies } from "@/calling/Emergencies";
import { Footer } from "@/ui/Footer";
import { Header } from "@/ui/Header";
import { Opening } from "@/ui/Opening";
import { about } from "@/words/about";
import { en } from "@/words/en";
import { vi } from "@/words/vi";

export const generateMetadata = about(
  "/call",
  { en: en.calling.page.title, vi: vi.calling.page.title },
  { en: en.calling.page.line, vi: vi.calling.page.line },
);

export default function Page() {
  return (
    <>
      <Opening />
      <Header />
      <Emergencies />
      <Footer />
    </>
  );
}
