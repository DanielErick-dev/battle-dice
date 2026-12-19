"use client";

import type { ReactNode } from "react";
import { HAS_SERVER } from "@/lib/api/url";
import { useSession, type Account } from "../session";
import { AccountForm } from "./AccountForm";

/** Shows its content to whoever is logged in, and the account form to everyone else. */
export function AccountGate({ children }: { children: (user: Account) => ReactNode }) {
  const state = useSession();
  if (!HAS_SERVER) {
    return (
      <p className="text-sm text-zinc-300">
        O jogo está rodando sem servidor, então só há partidas nesta tela. O README do projeto mostra como ligar o
        servidor.
      </p>
    );
  }
  if (state.kind === "loading") return <p className="text-sm text-zinc-400">Conectando…</p>;
  return state.kind === "in" ? children(state.user) : <AccountForm />;
}
