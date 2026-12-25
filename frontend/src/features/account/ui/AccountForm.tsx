"use client";

import { useState, type FormEvent } from "react";
import { cn } from "@/lib/utils";
import { session } from "../session";
import { useRequest } from "../useRequest";
import { useWaysIn } from "../waysIn";
import { FORM } from "./formStyles";
import { OrganizadorButton } from "./OrganizadorButton";

type Mode = "guest" | "login" | "register";

const MODES: Readonly<Record<Mode, { tab: string; submit: string; hint: string }>> = {
  guest: {
    tab: "Convidado",
    submit: "Jogar agora",
    hint: "Só um nome e pronto. O acesso fica neste navegador; dá para criar a conta depois sem perder nada.",
  },
  login: { tab: "Entrar", submit: "Entrar", hint: "Com o e-mail da conta que você já tem no jogo." },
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

/** Every way in, in one card: with the Organizador when the server has it, and by hand. */
export function AccountForm({ modes = ["guest", "login", "register"], ...props }: AccountFormProps) {
  const ways = useWaysIn();
  if (!ways) return <p className="text-sm text-zinc-400">Conectando…</p>;
  if (!ways.organizador) return <ManualForm modes={modes} {...props} />;
  const [first, ...rest] = modes.filter((mode) => mode !== "register");
  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <section aria-label="Organizador" className={cn(FORM.card, "flex flex-col gap-4")}>
        <p className="text-sm text-zinc-300">
          Guarda suas partidas em qualquer aparelho, coloca você no ranking, e o seu nível lá abre personagens aqui.
        </p>
        <OrganizadorButton />
      </section>
      {first && (
        <>
          <p className="text-center text-xs font-bold tracking-widest text-zinc-400 uppercase">ou</p>
          <ManualForm modes={[first, ...rest]} {...props} />
        </>
      )}
    </div>
  );
}

/** Guest, login and sign-up; the session store moves every screen on when it works. */
function ManualForm({
  modes,
  initialName = "",
  onDone,
}: AccountFormProps & { modes: NonNullable<AccountFormProps["modes"]> }) {
  const [mode, setMode] = useState<Mode>(modes[0]);
  const [name, setName] = useState(initialName);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { busy, error, run, clear } = useRequest();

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
              // A refusal still on its way would land on the tab moved to.
              disabled={busy}
              onClick={() => {
                setMode(option);
                clear();
              }}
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
