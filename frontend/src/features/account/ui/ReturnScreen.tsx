"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { MenuPage } from "@/features/shared/ui/MenuShell";
import { session } from "../session";
import { cameFrom } from "../trip";
import { useRequest } from "../useRequest";
import { FORM } from "./formStyles";
import { OrganizadorButton } from "./OrganizadorButton";

interface ReturnScreenProps {
  code?: string;
  state?: string;
  /** What the Organizador says went wrong, such as "access_denied". */
  refusal?: string;
}

/** Where the Organizador sends the player back to: finishes the login and returns them to where they were. */
export function ReturnScreen({ code, state, refusal }: ReturnScreenProps) {
  const router = useRouter();
  const { error, run } = useRequest();
  // The code works once, and React runs effects twice in development.
  const finishing = useRef(false);
  const answered = !refusal && !!code && !!state;

  useEffect(() => {
    if (!answered || finishing.current) return;
    finishing.current = true;
    void run(() => session.finishOrganizador({ code, state })).then((done) => {
      if (done) router.replace(cameFrom());
    });
  }, [answered, code, state, run, router]);

  if (answered && !error) {
    return (
      <MenuPage title="Entrar">
        <p className="text-sm text-zinc-300">Entrando com o Organizador…</p>
      </MenuPage>
    );
  }
  return (
    <MenuPage title="Entrar">
      <section aria-label="Login não concluído" className={`${FORM.card} flex w-full max-w-md flex-col gap-4`}>
        <p role="alert" className={FORM.error}>
          {error ??
            (refusal === "access_denied"
              ? "Você não autorizou o Battle Dice no Organizador, então o login parou aqui."
              : "O login não foi concluído. Tente de novo.")}
        </p>
        <OrganizadorButton label="Tentar de novo" />
        <Link href="/online" className={FORM.secondary}>
          Voltar
        </Link>
      </section>
    </MenuPage>
  );
}
