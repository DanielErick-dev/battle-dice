import type { Metadata } from "next";
import { ReturnScreen } from "@/features/account/ui/ReturnScreen";

export const metadata: Metadata = { title: "Entrar · Battle Dice", referrer: "no-referrer" };

interface ReturnPageProps {
  searchParams: Promise<{ code?: string | string[]; state?: string | string[]; error?: string | string[] }>;
}

const single = (value?: string | string[]) => (Array.isArray(value) ? value[0] : value);

export default async function ReturnPage({ searchParams }: ReturnPageProps) {
  const { code, state, error } = await searchParams;
  return <ReturnScreen code={single(code)} state={single(state)} refusal={single(error)} />;
}
