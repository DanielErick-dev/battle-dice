import { useState } from "react";
import { distanceBetween } from "@/game/domain/characters/themis/cards";
import { huntable } from "@/game/domain/characters/morwen/beasts";
import { MAX_FROGS } from "@/game/domain/characters/morwen/frog";
import { callable } from "@/game/domain/characters/morwen/morwen";
import { WEB_SLACK, webPairs } from "@/game/domain/characters/morwen/spider";
import { WOLF_DRAG } from "@/game/domain/characters/morwen/wolf";
import type { BeastKind } from "@/game/domain/characters/morwen/types";
import { TargetPicker } from "../hud/TargetPicker";
import { BEAST_TEXT } from "../morwenText";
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
  const { board, view, player } = ctx;
  if (weaving) {
    const pairs = webPairs(board, view.players, player.id);
    return (
      <TargetPicker
        title="Aranha"
        tone="text-red-400"
        subtitle={
          pairs.length > 0
            ? `Quem ela amarra? Os dois nunca ficam a mais de ${WEB_SLACK} casas um do outro.`
            : "Quem ela prende? Sozinho na teia: nada de portais e 1 casa a menos em cada dado."
        }
        alternatives={pairs.map(([first, second]) => ({
          label: `${first.name} + ${second.name}`,
          detail: `casas ${first.position} e ${second.position} · ${distanceBetween(board, first, second)} de distância`,
          onPick: () => ctx.use({ beast: "spider", targetIds: [first.id, second.id] }),
        }))}
        targets={pairs.length > 0 ? [] : seated(view, huntable(board, view.players, player.id))}
        detail={(target) => <span className="font-mono">{target.position}</span>}
        onPick={(targetId) => ctx.use({ beast: "spider", targetIds: [targetId] })}
        onCancel={ctx.cancel}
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
