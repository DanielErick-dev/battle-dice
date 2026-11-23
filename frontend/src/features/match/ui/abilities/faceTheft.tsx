import { faceTargets } from "@/game/domain/characters/warden/faceTheft";
import { ABILITY_TEXT } from "@/features/shared/text/abilityText";
import { TargetPicker } from "../hud/TargetPicker";
import { seated } from "./seated";
import type { AbilityFlow, AbilityScene } from "./types";

const robbable = ({ view, player }: AbilityScene) => faceTargets(view.players, player.id);

/** Roubo de Face: whose ability the Warden copies. */
export const faceTheft: AbilityFlow = {
  start: () => "picker",
  Picker: ({ ctx }) => (
    <TargetPicker
      title="Roubo de Face"
      tone="text-violet-300"
      subtitle="De quem você vai roubar a habilidade?"
      targets={seated(ctx.view, robbable(ctx))}
      detail={(player) => <span>{player.ability ? ABILITY_TEXT[player.ability].name : ""}</span>}
      onPick={(targetId) => ctx.use({ targetId })}
      onCancel={ctx.cancel}
    />
  ),
};
