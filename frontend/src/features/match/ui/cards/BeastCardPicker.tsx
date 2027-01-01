import type { CardTable } from "@/game/domain/cards/blocker";
import type { CardChoice } from "@/game/domain/cards/choice";
import {
  CLING_ROUNDS,
  SHE_WOLF_REACH,
  SHE_WOLF_RUN,
  shapes,
  whistleOptions,
} from "@/game/domain/characters/morwen/cards";
import type { Beast, BeastKind } from "@/game/domain/characters/morwen/types";
import { swapBodies } from "@/game/domain/characters/necromancer/cards";
import { progressOf } from "@/game/domain/characters/necromancer/dead";
import type { CardInstance, PlayerId } from "@/game/domain/types";
import { TargetPicker } from "../hud/TargetPicker";
import { BEAST_TEXT, WOLF_TEXT } from "../morwenText";
import { cardText } from "./cardText";

interface BeastCardPickerProps {
  card: CardInstance;
  table: CardTable;
  playerId: PlayerId;
  onPick: (choice: CardChoice) => void;
  onCancel: () => void;
}

const SHAPE_DETAIL: Readonly<Record<BeastKind, string>> = {
  wolf: `corre até ${SHE_WOLF_REACH} e para atrás do próximo rival; sem ninguém, anda ${SHE_WOLF_RUN}`,
  frog: "salta até a próxima casa de sapo",
  spider: `gruda no próximo rival por ${CLING_ROUNDS} rodadas`,
};

/** Cards that ask about one of their own creatures: which beast Morwen stirs or turns into, which body he wakes in. */
export function BeastCardPicker({ card, table, playerId, onPick, onCancel }: BeastCardPickerProps) {
  const title = cardText(card.cardId).name;
  if (card.cardId === "metamorphosis") {
    const able = shapes(table, playerId);
    return (
      <TargetPicker
        title={title}
        tone="text-red-400"
        subtitle="Em que fera você se transforma? Vale no lugar do dado."
        alternatives={(["wolf", "frog", "spider"] as const).map((form) => ({
          label: `${BEAST_TEXT[form].emoji} ${BEAST_TEXT[form].name}`,
          detail: SHAPE_DETAIL[form],
          onPick: () => onPick({ form }),
          unavailable: able.includes(form)
            ? undefined
            : form === "spider"
              ? "nenhum rival perto à frente"
              : "sem casa de sapo à frente",
        }))}
        onCancel={onCancel}
      />
    );
  }
  if (card.cardId === "bodySwap") {
    const player = table.players.find(({ id }) => id === playerId);
    const at = player ? Math.floor(progressOf(table.board, player)) : 0;
    const bodies = player ? swapBodies(table, player).toSorted((a, b) => b.tile - a.tile) : [];
    return (
      <TargetPicker
        title={title}
        tone="text-teal-300"
        subtitle="Em qual esqueleto você acorda?"
        alternatives={bodies.map(({ id, tile }) => ({
          label: `💀 Casa ${tile}`,
          detail: tile > at ? `${tile - at} à frente` : `${at - tile} atrás`,
          onPick: () => onPick({ beastId: id }),
        }))}
        onCancel={onCancel}
      />
    );
  }
  const nameOf = (id: PlayerId) => table.players.find((player) => player.id === id)?.name ?? "?";
  const actions = whistleOptions(table, playerId).flatMap(({ beast, targets }) =>
    beast.kind === "frog"
      ? targets.map((target) => ({
          label: `🐸 Sapo da casa ${beast.tile}`,
          detail: `engole ${target.name}`,
          onPick: () => onPick({ beastId: beast.id, targetId: target.id }),
        }))
      : [{ ...describe(beast, nameOf), onPick: () => onPick({ beastId: beast.id }) }],
  );
  return (
    <TargetPicker
      title={title}
      tone="text-red-400"
      subtitle="Qual fera age agora?"
      alternatives={actions}
      onCancel={onCancel}
    />
  );
}

function describe(beast: Exclude<Beast, { kind: "frog" }>, nameOf: (id: PlayerId) => string) {
  return beast.kind === "wolf"
    ? { label: `🐺 ${WOLF_TEXT[beast.form]}`, detail: beast.prey ? `morde ${nameOf(beast.prey)}` : "morde o líder" }
    : { label: "🕷️ Aranha", detail: `puxa ${beast.targets.map(nameOf).join(" e ")}` };
}
