import { useState } from "react";
import { distanceBetween } from "@/game/domain/board/march";
import { huntable } from "@/game/domain/characters/morwen/beasts";
import { MAX_FROGS } from "@/game/domain/characters/morwen/frog";
import { callable } from "@/game/domain/characters/morwen/morwen";
import { WEB_SLACK, webPairs } from "@/game/domain/characters/morwen/spider";
import { WOLF_DRAG } from "@/game/domain/characters/morwen/wolf";
import type { BeastKind } from "@/game/domain/characters/morwen/types";
import { TargetPicker } from "../hud/TargetPicker";
import { BEAST_TEXT } from "../morwenText";
import { tileName } from "../tileName";
import { seated } from "./seated";
import type { AbilityContext, AbilityFlow } from "./types";

const DETAIL: Readonly<Record<BeastKind, string>> = {
  wolf: `morde o líder: ${WOLF_DRAG} casas para trás`,
  spider: "prende dois rivais num fio",
  frog: "engole quem passar",
};

/** Morwen's call: the beast first, then whom the web ties or (on the board) where the frogs sit. */
function BeastPicker({ ctx }: { ctx: AbilityContext }) {
  const [weaving, setWeaving] = useState(false);
  const [first, setFirst] = useState<string | null>(null);
  const { board, view, player } = ctx;
  if (weaving) {
    const pairs = webPairs(board, view.players, player.id);
    const prey = huntable(board, view.players, player.id);
    const partnersOf = (id: string) =>
      pairs.flatMap(([one, other]) => (one.id === id ? [other] : other.id === id ? [one] : []));
    const tied = prey.find(({ id }) => id === first);
    return (
      <TargetPicker
        title="Aranha"
        tone="text-red-400"
        subtitle={
          tied
            ? `${tied.name} e quem mais? Os dois nunca ficam a mais de ${WEB_SLACK} casas um do outro.`
            : pairs.length > 0
              ? "Quem ela amarra? Escolha a primeira ponta do fio."
              : "Quem ela prende? Sozinho na teia: nada de portais e 1 casa a menos em cada dado."
        }
        targets={seated(view, tied ? partnersOf(tied.id) : prey)}
        unavailable={({ id }) =>
          !tied && pairs.length > 0 && partnersOf(id).length === 0 ? "Ninguém perto o bastante" : undefined
        }
        detail={(target) => (
          <span className="font-mono">
            {tied ? `a ${distanceBetween(board, tied, target)} de distância` : tileName(board, target.position)}
          </span>
        )}
        onPick={(targetId) => {
          if (pairs.length > 0 && !tied) setFirst(targetId);
          else ctx.use({ beast: "spider", targetIds: tied ? [tied.id, targetId] : [targetId] });
        }}
        onCancel={tied ? () => setFirst(null) : ctx.cancel}
        cancelLabel={tied ? "Voltar" : undefined}
      />
    );
  }
  const able = callable({ board, players: view.players, beasts: view.beasts }, player.id);
  const start: Readonly<Record<BeastKind, () => void>> = {
    wolf: () => ctx.use({ beast: "wolf" }),
    spider: () => setWeaving(true),
    frog: () => ctx.place("frogs"),
  };
  return (
    <TargetPicker
      title="Chamado das Feras"
      tone="text-red-400"
      subtitle="Qual fera você chama?"
      alternatives={(["wolf", "spider", "frog"] as const).map((kind) => ({
        label: `${BEAST_TEXT[kind].emoji} ${BEAST_TEXT[kind].name}`,
        detail: DETAIL[kind],
        onPick: start[kind],
        unavailable: able.includes(kind)
          ? undefined
          : kind === "frog"
            ? `já há ${MAX_FROGS} no mapa`
            : "nenhum rival no caminho",
      }))}
      onCancel={ctx.cancel}
    />
  );
}

export const beastCall: AbilityFlow = { start: () => "picker", Picker: BeastPicker };
