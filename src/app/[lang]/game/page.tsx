import { Game } from "@/game/ui/Game";
import { UI } from "@/game/ui/words";
import { about } from "@/words/about";

export const generateMetadata = about("/game", UI.title, {
  en: "Somebody collapses in a street in Ho Chi Minh City. You see it happen, and you act.",
  vi: "Có người ngã quỵ trên một con đường ở Thành phố Hồ Chí Minh. Bạn thấy tận mắt, và bạn ra tay giúp.",
});

export default function Page() {
  return <Game />;
}
