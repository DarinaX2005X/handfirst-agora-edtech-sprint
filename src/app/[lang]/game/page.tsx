import { preload } from "react-dom";
import { FIGURES } from "@/game/people/names";
import { Game } from "@/game/ui/Game";
import { UI } from "@/game/ui/words";
import { packUrl } from "@/voice/pack";
import { about } from "@/words/about";

export const generateMetadata = about("/game", UI.title, {
  en: "Somebody collapses in a street in Ho Chi Minh City or in Lisbon. You see it happen, and you act.",
  vi: "Có người ngã quỵ trên một con đường ở Thành phố Hồ Chí Minh hoặc Lisbon. Bạn thấy tận mắt, và bạn ra tay giúp.",
});

export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const lang = (await params).lang === "vi" ? "vi" : "en";
  // The people are large and always needed. They set out together with the page, but let its scripts pass first.
  for (const name of FIGURES) preload(`/game/figures/${name}.bin`, { as: "fetch", crossOrigin: "anonymous", fetchPriority: "low" });
  preload(packUrl("game-street", lang), { as: "fetch", crossOrigin: "anonymous", fetchPriority: "low" });
  return <Game />;
}
