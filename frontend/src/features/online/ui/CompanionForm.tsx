import { UserPlus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { FORM } from "@/features/account/ui/formStyles";
import { cn } from "@/lib/utils";

// The same limits the server puts on every name (backend auth/schemas.py).
const NAME_MIN = 2;
const NAME_MAX = 20;

/** Sits a friend down at this very screen: they need no account, only a name. */
export function CompanionForm({ busy, onAdd }: { busy: boolean; onAdd: (name: string) => void }) {
  const [name, setName] = useState<string | null>(null);
  if (name === null) {
    return (
      <button type="button" disabled={busy} onClick={() => setName("")} className={cn(FORM.secondary, "w-fit")}>
        <UserPlus className="size-4" /> Jogador neste computador
      </button>
    );
  }
  const add = (event: FormEvent) => {
    event.preventDefault();
    onAdd(name.trim());
    setName(null);
  };
  return (
    <form onSubmit={add} className="flex flex-wrap items-center gap-2">
      <input
        autoFocus
        aria-label="Nome de quem vai jogar com você"
        placeholder="Nome de quem joga com você"
        value={name}
        maxLength={NAME_MAX}
        onChange={(event) => setName(event.target.value)}
        className={cn(FORM.input, "max-w-64")}
      />
      <button type="submit" disabled={busy || name.trim().length < NAME_MIN} className={FORM.primary}>
        Adicionar
      </button>
      <button type="button" onClick={() => setName(null)} className={FORM.secondary}>
        Cancelar
      </button>
    </form>
  );
}
