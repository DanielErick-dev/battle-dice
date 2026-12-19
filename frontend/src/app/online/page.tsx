import type { Metadata } from "next";
import { OnlineScreen } from "@/features/online/ui/OnlineScreen";

export const metadata: Metadata = { title: "Online · Battle Dice" };

export default function OnlinePage() {
  return <OnlineScreen />;
}
