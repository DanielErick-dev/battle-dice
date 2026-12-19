"use client";

import { useState, type FormEvent } from "react";
import { cn } from "@/lib/utils";
import { session } from "../session";
import { useRequest } from "../useRequest";
import { FORM } from "./formStyles";

type Mode = "guest" | "login" | "register";

const MODES: Readonly<Record<Mode, { tab: string; submit: string; hint: string }>> = {
  guest: {
    tab: "Convidado",
    submit: "Jogar agora",
    hint: "Só um nome e pronto. O histórico fica neste navegador; dá para criar a conta depois sem perder nada.",
  },
  login: { tab: "Entrar", submit: "Entrar", hint: "Com a conta que você já tem." },
  register: {
    tab: "Criar conta",
    submit: "Criar conta",
    hint: "Guarda suas partidas em qualquer aparelho e coloca você no ranking.",
  },
};

interface AccountFormProps {
  modes?: readonly [Mode, ...Mode[]];
  /** Fills the name in, for a guest turning into an account. */
  initialName?: string;
  onDone?: () => void;
}

/** Guest, login and sign-up in one card; the session store moves every screen on when it works. */
export function AccountForm({ modes = ["guest", "login", "register"], initialName = "", onDone }: AccountFormProps) {
  const [mode, setMode] = useState<Mode>(modes[0]);
  const [name, setName] = useState(initialName);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { busy, error, run } = useRequest();

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const requests: Record<Mode, () => Promise<void>> = {
      guest: () => session.playAsGuest(name.trim()),
      login: () => session.login({ email: email.trim(), password }),
      register: () => session.register({ name: name.trim(), email: email.trim(), password }),
    };
    if (await run(requests[mode])) onDone?.();
  };

  return (
    <section aria-label="Sua conta" className={cn(FORM.card, "flex w-full max-w-md flex-col gap-5")}>
      {modes.length > 1 && (
        <div role="tablist" className="flex gap-1 rounded-xl bg-black/30 p-1">
          {modes.map((option) => (
            <button
              key={option}
              type="button"
              role="tab"
              aria-selected={option === mode}
              onClick={() => setMode(option)}
              className={cn(
                "flex-1 rounded-lg px-2 py-2 text-xs font-bold tracking-wider uppercase transition",
                option === mode ? "bg-white/15 text-white" : "text-zinc-400 hover:text-white",
              )}
            >
              {MODES[option].tab}
            </button>
          ))}
        </div>
      )}
      <p className="text-sm text-zinc-300">{MODES[mode].hint}</p>

      <form onSubmit={submit} className="flex flex-col gap-4">
        {mode !== "login" && (
          <label className="flex flex-col gap-1.5">
            <span className={FORM.label}>Nome na mesa</span>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
              minLength={2}
              maxLength={20}
              autoComplete="nickname"
              className={FORM.input}
            />
          </label>
        )}
        {mode !== "guest" && (
          <>
            <label className="flex flex-col gap-1.5">
              <span className={FORM.label}>E-mail</span>
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
                autoComplete="email"
                className={FORM.input}
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className={FORM.label}>Senha</span>
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                minLength={mode === "register" ? 8 : undefined}
                maxLength={128}
                autoComplete={mode === "register" ? "new-password" : "current-password"}
                className={FORM.input}
              />
              {mode === "register" && <span className="text-xs text-zinc-400">Pelo menos 8 caracteres.</span>}
            </label>
          </>
        )}
        {error && (
          <p role="alert" className={FORM.error}>
            {error}
          </p>
        )}
        <button type="submit" disabled={busy} className={FORM.primary}>
          {busy ? "Aguarde…" : MODES[mode].submit}
        </button>
      </form>
    </section>
  );
}
