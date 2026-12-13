import { useTurnState } from "@/lib/useTurnState";
import type { AbilityId } from "@/game/domain/abilities/ability";
import { stolenBlocker } from "@/game/domain/characters/warden/faceTheft";
import type { Board, Player, TileId } from "@/game/domain/types";
import type { MatchStore } from "../../model/matchStore";
import type { MatchView, ViewerControls } from "../../model/matchView";
import type { BoardPicking } from "../../scene/board/pickCursor";
import type { CardChoice } from "@/game/domain/cards/choice";
import { ABILITY_FLOWS, placementOf, type AbilityContext, type AbilityScene, type Placement } from "../abilities";

const NO_TILES: TileId[] = [];

/** Using the active player's ability: its picker, the tiles being picked on the board, and what those send. */
export function useAbilityUse(
  store: MatchStore,
  view: MatchView,
  controls: ViewerControls,
  board: Board,
  activePlayer: Player | undefined,
) {
  // These choices belong to the turn they're made on: the next player starts with none of them.
  /** An ability's picker is open (whom to aim at, which power or cards: see ui/abilities). */
  const [choosing, setChoosing] = useTurnState(false, view.activePlayerId);
  /** Picking tiles on the board for an ability (seals, apparitions, black fire), and those picked so far. */
  const [placing, setPlacing] = useTurnState<Placement | null>(null, view.activePlayerId);
  const [picked, setPicked] = useTurnState<TileId[]>(NO_TILES, view.activePlayerId);
  const stopPlacing = () => {
    setPlacing(null);
    setPicked([]);
  };
  const undoPick = () => setPicked((current) => current.slice(0, -1));
  /** The Shadow Warden firing a stolen ability rather than his own: its slot, and whether a pair is fused. */
  const [stolen, setStolen] = useTurnState<{ slot: number; fuse: boolean } | null>(null, view.activePlayerId);
  const stolenAbility = stolen ? activePlayer?.warden.stolen[stolen.slot] : undefined;
  const ability = stolenAbility ?? activePlayer?.ability ?? null;
  const flow = ability ? ABILITY_FLOWS[ability] : undefined;
  const scene: AbilityScene | null = activePlayer ? { board, view, player: activePlayer } : null;
  const fire = (choice?: Parameters<MatchStore["activateAbility"]>[0]) => {
    if (stolen) store.useStolenAbility(stolen.slot, stolen.fuse, choice);
    else store.activateAbility(choice);
    setStolen(null);
  };
  const abilityCtx: AbilityContext | null = scene && {
    ...scene,
    use: (choice) => {
      setChoosing(false);
      fire(choice);
    },
    place: (placement) => {
      setChoosing(false);
      setPlacing(placement);
    },
    cancel: () => {
      setChoosing(false);
      setStolen(null);
    },
  };
  const start = (ability: AbilityId | null | undefined, fireNow: () => void) => {
    const next = ability ? ABILITY_FLOWS[ability] : undefined;
    const first = scene && next ? next.start(scene) : null;
    if (first === "picker") setChoosing(true);
    else if (first) setPlacing(first);
    else fireNow();
  };
  const activateAbility = () => start(activePlayer?.ability, () => store.activateAbility());
  const fireStolen = (slot: number, fuse: boolean) => {
    const picked = activePlayer?.warden.stolen[slot];
    setStolen({ slot, fuse });
    start(picked, () => {
      store.useStolenAbility(slot, fuse);
      setStolen(null);
    });
  };
  // Setting the Void's things down and flooding at will need no charge, only the player's moment to act.
  const free = typeof placing === "object" || placing === "flood";
  // A stolen ability answers to its own slot, not to his Face Theft's charge.
  const canFire =
    stolen && activePlayer
      ? controls.canRoll && stolenBlocker(activePlayer, stolen.slot, stolen.fuse) === null
      : controls.canActivateAbility;
  const canPlace = placing !== null && (free ? controls.canRoll : canFire);
  const placement = placing && scene && canPlace ? placementOf(placing, scene) : null;
  const picking: BoardPicking | null = placement && {
    tiles: new Set(
      picked.length >= placement.steps.length
        ? []
        : (placement.tilesAt?.(picked) ?? placement.tiles.filter((tile) => !picked.includes(tile))),
    ),
    picked: picked.flatMap((tile, index) => {
      const step = placement.steps[index];
      return step ? [{ tile, tag: step.tag, color: step.color }] : [];
    }),
    // Dancers may share a tile; anything else is placed once per tile.
    onPick: (tile) =>
      setPicked((current) => (current.includes(tile) && !placement.tilesAt ? current : [...current, tile])),
    cursor: placement.cursor,
    focus: placement.focusAt?.(picked),
  };
  const releaseVoidItem = (release: number, doubled: boolean) => setPlacing({ release, doubled });
  const floodAtWill = () => setPlacing("flood");
  /** The Grand Ball card, its cards to burn picked: its dance is picked on the board. */
  const danceGrandBall = (cardUid: string, choice: CardChoice) => setPlacing({ grandBall: cardUid, choice });
  return {
    canFire,
    fireStolen,
    floodAtWill,
    danceGrandBall,
    choosing,
    AbilityPicker: flow?.Picker,
    abilityCtx,
    activateAbility,
    releaseVoidItem,
    placement,
    picking,
    picked,
    undoPick,
    stopPlacing,
  };
}
