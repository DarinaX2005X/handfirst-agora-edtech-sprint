import type { Metadata } from "next";
import { Game } from "@/game/ui/Game";

export const metadata: Metadata = {
  title: "The street",
  description: "Somebody collapses in a street in Ho Chi Minh City. You see it happen, and you act.",
};

export default function Page() {
  return <Game />;
}
