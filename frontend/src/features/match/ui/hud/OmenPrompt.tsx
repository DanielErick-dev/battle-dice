import { dollTargets } from "@/game/domain/characters/morwen/doll";
import type { OmenAnswer } from "@/game/domain/characters/morwen/types";
import type { Board } from "@/game/domain/types";
import type { MatchView } from "../../model/matchView";
import { seated } from "../abilities/seated";
import { HARM_TEXT } from "../morwenText";
import { TargetPicker } from "./TargetPicker";

interface OmenPromptProps {
  view: MatchView;
  board: Board;
  onAnswer: (answer: OmenAnswer) => void;
}

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Whatever Morwen's magic is asking: the doll, a frog's toll, the frog that leaves or which die counts. */
export function OmenPrompt({ view, board, onAnswer }: OmenPromptProps) {
  const omen = view.pendingOmen;
  if (!omen) return null;
  switch (omen.kind) {
    case "doll":
      return (
        <TargetPicker
          title="Boneco de Vodu"
          tone="text-red-400"
          subtitle={`${capital(HARM_TEXT[omen.harm])} vai te pegar. Quer que outro sofra no seu lugar? Se o escolhido estiver protegido, você sofre.`}
          targets={seated(view, dollTargets(board, view.players, omen.playerId))}
          detail={(player) => <span className="font-mono">{player.position}</span>}
          onPick={(targetId) => onAnswer({ targetId })}
          onCancel={() => onAnswer({})}
          cancelLabel="Guardar o boneco"
        />
      );
    case "toll":
      return (
        <TargetPicker
          title="O sapo te reconheceu"
          tone="text-lime-400"
          subtitle={`Alimente-o para passar${omen.rest > 0 ? ` e andar mais ${omen.rest}` : ""}, ou seja engolido de novo.`}
          alternatives={[
            { label: "Alimentar", detail: `${omen.cost} de energia`, onPick: () => onAnswer({ pay: true }) },
            {
              label: "Ser engolido",
              detail: "perde a próxima vez e volta casas",
              onPick: () => onAnswer({ pay: false }),
            },
          ]}
        />
      );
    case "farewell":
      return (
        <TargetPicker
          title="Um sapo vai embora"
          tone="text-lime-400"
          subtitle="Escolha qual sai. O outro fica por mais 4 rodadas."
          alternatives={view.beasts.flatMap((beast) =>
            beast.kind === "frog" && omen.beastIds.includes(beast.id)
              ? [
                  {
                    label: `Sapo da casa ${beast.tile}`,
                    detail: "sai do mapa",
                    onPick: () => onAnswer({ beastId: beast.id }),
                  },
                ]
              : [],
          )}
        />
      );
    case "dice":
      return (
        <TargetPicker
          title="Lua Carmesim"
          tone="text-red-400"
          subtitle="Dois dados caíram. Qual deles vale?"
          alternatives={[...new Set(omen.dice)].map((die) => ({
            label: `🎲 ${die}`,
            detail: die === 1 ? "anda 1 casa" : `anda ${die} casas`,
            onPick: () => onAnswer({ value: die }),
          }))}
        />
      );
  }
}
