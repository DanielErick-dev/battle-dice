import type { Metadata } from "next";
import { CardsScreen } from "@/features/codex/CardsScreen";

export const metadata: Metadata = { title: "Cartas · Battle Dice" };

export default function CardsPage() {
  return <CardsScreen />;
}
