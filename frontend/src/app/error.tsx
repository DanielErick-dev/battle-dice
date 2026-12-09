"use client";

import { useEffect } from "react";
import { NoticeScreen } from "@/features/shared/ui/NoticeScreen";
import { hasWebGL } from "@/features/shared/ui/webgl";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error("[battle-dice]", error), [error]);

  if (!hasWebGL()) {
    return (
      <NoticeScreen title="Sem gráficos 3D">
        Este navegador não consegue desenhar o tabuleiro (falta WebGL 2). Atualize o navegador ou ative a aceleração por
        hardware nas configurações dele.
      </NoticeScreen>
    );
  }
  return (
    <NoticeScreen
      title="Algo deu errado"
      actions={
        <button
          type="button"
          onClick={reset}
          className="rounded-xl bg-orange-700 px-5 py-2.5 text-sm font-bold tracking-wide uppercase transition-colors hover:bg-orange-600"
        >
          Tentar de novo
        </button>
      }
    >
      A tela travou num erro inesperado. Tente de novo; se continuar, volte ao menu e comece outra partida.
    </NoticeScreen>
  );
}
