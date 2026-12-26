import { preload } from "react-dom";
import { FIGURES } from "@/game/people/names";
import { Game } from "@/game/ui/Game";
import { UI } from "@/game/ui/words";
import { packUrl } from "@/voice/pack";
import { about } from "@/words/about";

export const generateMetadata = about("/game", UI.title, {
  en: "Somebody collapses in a street in Ho Chi Minh City. You see it happen, and you act.",
  vi: "Có người ngã quỵ trên một con đường ở Thành phố Hồ Chí Minh. Bạn thấy tận mắt, và bạn ra tay giúp.",
});

export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const lang = (await params).lang === "vi" ? "vi" : "en";
  // The people are large and always needed. They set out together with the page, and not only after its scripts.
  for (const name of FIGURES) preload(`/game/people/${name}.bin`, { as: "fetch", crossOrigin: "anonymous" });
  preload(packUrl("game-street", lang), { as: "fetch", crossOrigin: "anonymous" });
  return <Game />;
}
