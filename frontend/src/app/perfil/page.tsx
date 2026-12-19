import type { Metadata } from "next";
import { ProfileScreen } from "@/features/online/ui/ProfileScreen";

export const metadata: Metadata = { title: "Perfil · Battle Dice" };

export default function ProfilePage() {
  return <ProfileScreen />;
}
