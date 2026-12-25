"use client";

import { ListChecks } from "lucide-react";
import { session } from "../session";
import { leaveFor } from "../trip";
import { useRequest } from "../useRequest";
import { FORM } from "./formStyles";

/** Takes the player to the Organizador to log in; they come back through /entrar. */
export function OrganizadorButton({ label = "Entrar com o Organizador" }: { label?: string }) {
  const { busy, error, run } = useRequest();
  return (
    <div className="flex flex-col gap-3">
      <button
        type="button"
        disabled={busy}
        onClick={() => void run(async () => leaveFor(await session.askOrganizador()))}
        className={FORM.primary}
      >
        <ListChecks className="size-4" /> {busy ? "Aguarde…" : label}
      </button>
      {error && (
        <p role="alert" className={FORM.error}>
          {error}
        </p>
      )}
    </div>
  );
}
