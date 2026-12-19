import type { Metadata } from "next";
import { ReplayScreen } from "@/features/online/ui/ReplayScreen";

export const metadata: Metadata = { title: "Replay · Battle Dice" };

interface ReplayPageProps {
  searchParams: Promise<{ partida?: string }>;
}

export default async function ReplayPage({ searchParams }: ReplayPageProps) {
  const { partida = "" } = await searchParams;
  return <ReplayScreen key={partida} matchId={partida} />;
}
