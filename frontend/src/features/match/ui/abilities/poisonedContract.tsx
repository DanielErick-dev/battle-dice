import { TargetPicker } from "../hud/TargetPicker";
import { seated } from "./seated";
import type { AbilityFlow, AbilityScene } from "./types";

const signable = ({ view, player }: AbilityScene) => view.players.filter((other) => other.id !== player.id);

/** Contrato Envenenado: whose hand the two Sealed Scrolls slip into. */
export const poisonedContract: AbilityFlow = {
  start: (scene) => (signable(scene).length > 0 ? "picker" : null),
  Picker: ({ ctx }) => (
    <TargetPicker
      title="Contrato Envenenado"
      tone="text-lime-300"
      subtitle="Na mão de quem vão os pergaminhos selados?"
      targets={seated(ctx.view, signable(ctx))}
      detail={(player) => <span className="font-mono">{player.hand.length} cartas</span>}
      onPick={(targetId) => ctx.use({ targetId })}
      onCancel={ctx.cancel}
    />
  ),
};
