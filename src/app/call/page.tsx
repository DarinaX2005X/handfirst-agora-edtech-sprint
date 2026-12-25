import type { Metadata } from "next";
import { Emergencies } from "@/calling/Emergencies";
import { Footer } from "@/ui/Footer";
import { Header } from "@/ui/Header";
import { Opening } from "@/ui/Opening";
import { en } from "@/words/en";

export const metadata: Metadata = {
  title: en.calling.page.title,
  description: en.calling.page.line,
};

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
