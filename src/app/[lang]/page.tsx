import { Call } from "@/landing/Call";
import { Camera } from "@/landing/Camera";
import { Closing } from "@/landing/Closing";
import { Game } from "@/landing/Game";
import { Hero } from "@/landing/Hero";
import { Inside } from "@/landing/Inside";
import { Return } from "@/landing/Return";
import { Skills } from "@/landing/Skills";
import { Sources } from "@/landing/Sources";
import { Footer } from "@/ui/Footer";
import { Header } from "@/ui/Header";
import { Opening } from "@/ui/Opening";
import { aboutHome } from "@/words/about";

export const generateMetadata = aboutHome;

export default function Page() {
  return (
    <>
      <Opening home />
      <Header opening />
      <main>
        <Hero />
        <Skills />
        <Inside />
        <Camera />
        <Call />
        <Return />
        <Game />
        <Sources />
        <Closing />
      </main>
      <Footer />
    </>
  );
}
