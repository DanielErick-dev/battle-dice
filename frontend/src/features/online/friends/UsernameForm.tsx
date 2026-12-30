"use client";

import { useState, type FormEvent } from "react";
import { session, type Account } from "@/features/account/session";
import { FORM } from "@/features/account/ui/formStyles";
import { useRequest } from "@/features/account/useRequest";
import { cn } from "@/lib/utils";

/** The @ friends find this account by. */
export function UsernameForm({ user }: { user: Account }) {
  const [typed, setTyped] = useState(user.username ?? "");
  const { busy, error, run } = useRequest();
  const username = typed.trim().replace(/^@/, "").toLowerCase();
  const submit = (event: FormEvent) => {
    event.preventDefault();
    void run(() => session.pickUsername(username));
  };
  return (
    <form onSubmit={submit} className={cn(FORM.card, "flex flex-wrap items-end gap-3")}>
      <label className="flex min-w-48 flex-1 flex-col gap-1.5">
        <span className={FORM.label}>Seu @ · é por ele que os amigos te acham</span>
        <input
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
          required
          pattern="@?[A-Za-z0-9_]{3,20}"
          title="De 3 a 20 letras sem acento, números ou _"
          placeholder="@seu_nome"
          autoCapitalize="none"
          autoComplete="off"
          spellCheck={false}
          className={FORM.input}
        />
      </label>
      <button type="submit" disabled={busy || username === (user.username ?? "")} className={FORM.primary}>
        Salvar @
      </button>
      {error && (
        <p role="alert" className={cn(FORM.error, "w-full")}>
          {error}
        </p>
      )}
    </form>
  );
}
