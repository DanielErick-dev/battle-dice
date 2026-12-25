"use client";

import { Copy } from "lucide-react";
import { useState } from "react";

function useCopy(promptTitle: string) {
  const [copied, setCopied] = useState(false);
  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // No clipboard outside https and localhost: show it to copy by hand.
      window.prompt(promptTitle, text);
    }
  };
  return { copied, copy };
}

/** The code to type on "Entrar com código", large enough to read out loud. */
export function CopyCode({ code }: { code: string }) {
  const { copied, copy } = useCopy("Copie o código da sala:");
  return (
    <button
      type="button"
      onClick={() => void copy(code)}
      title="Copiar o código da sala"
      className="flex items-center gap-2.5 rounded-lg bg-white/[0.06] px-3 py-1 ring-1 ring-white/20 hover:bg-white/10"
    >
      <span className="text-sm text-zinc-300">Código</span>
      <span className="font-mono text-xl font-black tracking-[0.2em] text-white">{code}</span>
      <Copy className="size-4 text-zinc-300" aria-hidden />
      <span role="status" className="text-sm font-bold text-emerald-300 empty:hidden">
        {copied ? "Copiado!" : ""}
      </span>
    </button>
  );
}

export function CopyLink({ code }: { code: string }) {
  const { copied, copy } = useCopy("Copie o link da sala:");
  return (
    <button
      type="button"
      onClick={() => void copy(new URL(`/sala?codigo=${code}`, window.location.origin).href)}
      className="flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-bold text-amber-200 ring-1 ring-amber-300/40 hover:bg-amber-300/10"
    >
      <Copy className="size-4" /> {copied ? "Link copiado!" : "Copiar link da sala"}
    </button>
  );
}
