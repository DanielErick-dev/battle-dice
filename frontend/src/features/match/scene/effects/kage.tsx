/** Kage Rubra: her Susanoo armour and the black fire on the board. */
import type { Object3D } from "three";
import { playerColor } from "@/features/characters";
import { ShieldBubble } from "../vfx/CardEffects";
import { hasGreatWings } from "./cards";
import { SashKunai } from "@/features/characters/kage/SashKunai";
import { Susanoo } from "@/features/characters/kage/Susanoo";
import { BlackFlameMark } from "@/features/characters/kage/BlackFlameMark";
import type { BoardFx, TokenFx } from "./types";

/** Spectral Armour as a plain shell, for anyone without a look of their own. */
export function ArmourShell({ token }: { token: TokenFx }) {
  const { spectralArmour, shielded, divineAegis } = token.player;
  return (
    spectralArmour > 0 &&
    !shielded &&
    divineAegis === 0 &&
    !token.character?.armourLook && (
      <ShieldBubble color={token.color} winged={hasGreatWings(token)} seated={token.live.seated} />
    )
  );
}

/** In the figure's frame, so it faces the way she does. */
export function SusanooArmour({ token }: { token: TokenFx }) {
  return (
    token.character?.armourLook === "susanoo" && (
      <Susanoo active={token.player.spectralArmour > 0} strike={token.repels} />
    )
  );
}

export function BlackFlames({ fx: { view, layout, shown } }: { fx: BoardFx }) {
  return view.blackFlames
    .filter(({ tile }) => shown(tile))
    .map(({ tile, owner }) => (
      <BlackFlameMark
        key={`flame${tile}`}
        position={layout.position(tile)}
        outline={layout.slab(tile)?.outline}
        color={playerColor(owner)}
      />
    ));
}

export function HungKunai({ token, figure }: { token: TokenFx; figure: Object3D }) {
  const beats = token.character?.sashKunai;
  return beats && <SashKunai figure={figure} beats={beats} acting={token.live.acting} />;
}
