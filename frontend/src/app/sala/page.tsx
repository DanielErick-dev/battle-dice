import type { Metadata } from "next";
import { RoomScreen } from "@/features/online/ui/RoomScreen";
import { parseRoomCode } from "@/features/shared/party/roomCode";

export const metadata: Metadata = { title: "Sala · Battle Dice" };

interface RoomPageProps {
  searchParams: Promise<{ codigo?: string }>;
}

// Keyed, so following a link to another room starts clean.
export default async function RoomPage({ searchParams }: RoomPageProps) {
  const code = parseRoomCode((await searchParams).codigo);
  return <RoomScreen key={code} code={code} />;
}
