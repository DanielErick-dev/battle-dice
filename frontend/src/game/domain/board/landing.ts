import { isRival } from "../core/teams";
import { applyTileEffect } from "./tileEffects";
import { breakSeal } from "../characters/scribe/seals";
import { canSwallow, offerSwallow } from "../characters/zarek/void";
import { fallIfInHell, inHell, isFallen } from "../characters/seraphiel/seraph";
import { getTile } from "./board";
import { inSusanoo } from "../core/playerStatus";
import { isBlessed } from "./blessings";
import { moveHiddenTrap, strike, strikeScar, threatAt } from "./harm";
import { moveTo, playerIn, type Draft } from "../core/draft";
import { repelledBySusanoo, scorch, sweptBySusanoo } from "../characters/kage/flames";
import { stirEnchantment } from "../characters/fairy/snow";
import { landOnScarlet } from "../characters/akane/fire";
import { weedOut } from "../characters/vinicius/weeding";
import { invertedLanding } from "../characters/alchemist/inversion";
import { soak } from "../characters/auric/tide";
import { charmOnLanding } from "../characters/enchantress/charm";
import { morwenLanding } from "../characters/morwen/doll";
import { fallThroughGate } from "../characters/seraphiel/cards";
import type { Threat, TileId } from "./types";
import type { PlayerId } from "../core/state";

interface LandingOptions {
  /** Morwen has already answered for this tile. */
  dollAsked?: boolean;
  /** The doll took the water: the rest of the tile is still hers. */
  dry?: boolean;
}

/** Destinations never chain into another effect; a ward prompt pauses resolving until resolveWard. */
export function resolveLanding(draft: Draft, playerId: PlayerId, landed: TileId, options: LandingOptions = {}): void {
  resolveTile(draft, playerId, landed, options);
  if (draft.omen) return;
  // Where the move really ends, after whatever the tile did: a trap thrown back from beside her doesn't charm.
  charmOnLanding(draft, playerId);
}

function resolveTile(
  draft: Draft,
  playerId: PlayerId,
  landed: TileId,
  { dollAsked = false, dry = false }: LandingOptions,
): void {
  const { board } = draft.state;
  const { effect, rift } = getTile(board, landed);
  moveTo(draft, playerId, landed);
  if (morwenLanding(draft, playerId, landed, dollAsked)) return;
  if (!dry && playerIn(draft, playerId).morwen.moon === 0) soak(draft, playerId, landed);
  // The Fallen Angel's gate opens under whoever else stops on it.
  if (fallThroughGate(draft, playerId, landed)) return;

  // Kage Rubra's Susanoo keeps her tile to herself: thrown back, whatever's on the tile.
  if (repelledBySusanoo(draft, playerId, landed)) return;
  // She herself sweeps anyone off the tile she stops on, then the tile acts on her as usual.
  sweptBySusanoo(draft, playerId, landed);
  fallIfInHell(draft, playerId);

  // Under black fire the tile is gone for now: only the fire is there.
  if (draft.blackFlames.some((flame) => flame.tile === landed)) {
    scorch(draft, playerId, landed);
    return;
  }
  // Under Akane's scarlet fire too, only the fire is there.
  if (landOnScarlet(draft, playerId, landed)) return;
  // Snow, or Eternal Winter's ice, has taken the tile's harm for good: it stirs instead.
  if (stirEnchantment(draft, playerId, landed)) return;
  // A seal written here breaks first; whatever else is on the tile (a hidden trap) waits.
  if (breakSeal(draft, playerId, landed)) return;
  // The Void's purple mark has taken the tile over: only its harm is there, and never for Zarek.
  const scar = draft.voidScars.find((candidate) => candidate.tile === landed);
  if (scar) {
    strikeScar(draft, playerId, scar);
    return;
  }

  // The Alchemist's Inversion turns the tile itself around, before any ward or shield is asked.
  if (invertedLanding(draft, playerId, landed)) return;

  const threat = threatAt(draft, landed);
  const skipping = effect.kind === "skipTurn" && !draft.destroyedTraps.includes(landed);
  const harm: Threat | null = threat ?? (skipping ? "skipTurn" : null);
  // A rift never harms the side that opened it; with the Void ready Zarek may swallow it back.
  if (rift && !isRival(draft.players, playerId, rift.owner)) {
    if (harm && canSwallow(playerIn(draft, playerId))) offerSwallow(draft, playerId, landed, harm);
    return;
  }
  // Vinicius hoes a trap out before it can bite, wards or not.
  if (weedOut(draft, playerId, landed, harm)) return;
  // Hell is the Fallen Angel's own: its curses, setbacks and lost turns don't touch him.
  if (harm && isFallen(playerIn(draft, playerId)) && inHell(board, landed)) {
    draft.events.push({ type: "trapBlocked", playerId, tile: landed, ward: "fallen", hidden: false });
    return;
  }
  // Untamed: they take the hit and don't even notice. A hidden trap shows itself and moves on.
  const unharmed = playerIn(draft, playerId);
  if (harm && (unharmed.untamed > 0 || unharmed.tenzai.converged > 0)) {
    if (threat === "hiddenTrap") moveHiddenTrap(draft, landed);
    draft.events.push({
      type: "trapBlocked",
      playerId,
      tile: landed,
      ward: unharmed.untamed > 0 ? "untamed" : "convergence",
      hidden: threat === "hiddenTrap",
    });
    return;
  }
  // Up on the Colossus the ground can't get at him; it steps on a hidden trap all the same.
  if (harm && playerIn(draft, playerId).necromancer.colossus > 0) {
    if (threat === "hiddenTrap") moveHiddenTrap(draft, landed);
    draft.events.push({
      type: "trapBlocked",
      playerId,
      tile: landed,
      ward: "colossus",
      hidden: threat === "hiddenTrap",
    });
    return;
  }
  // Inside a Susanoo the board's harm can't reach her, all but a hidden trap's spike from below.
  if (harm && harm !== "hiddenTrap" && inSusanoo(playerIn(draft, playerId))) {
    draft.events.push({ type: "trapBlocked", playerId, tile: landed, ward: "susanoo", hidden: false });
    return;
  }
  // Heaven's Halo keeps the harm off: no need to spend a ward on it.
  if (threat && isBlessed(board, playerIn(draft, playerId), "halo")) {
    if (threat === "hiddenTrap") moveHiddenTrap(draft, landed);
    draft.events.push({ type: "trapBlocked", playerId, tile: landed, ward: "halo", hidden: threat === "hiddenTrap" });
    return;
  }
  // Zarek is asked first: he may rather keep the Void's charge (or his Arcane Shield) and take it.
  if (harm && canSwallow(playerIn(draft, playerId))) {
    offerSwallow(draft, playerId, landed, harm);
    return;
  }
  if (threat) {
    strike(draft, playerId, landed, threat);
    return;
  }
  applyTileEffect(draft, playerId, landed, effect, { skipping });
}
