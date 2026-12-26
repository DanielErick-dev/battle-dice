import { rivalsOf } from "@/game/domain/core/teams";
import { freezableTiles, frozenTiles } from "@/game/domain/characters/fairy/winter";
import { flammableTiles } from "@/game/domain/characters/kage/flames";
import { floodable } from "@/game/domain/characters/auric/tide";
import type { TileId } from "@/game/domain/types";
import { wallableTiles } from "@/game/domain/characters/tenzai/elements";
import { freeLilies, frogRoom } from "@/game/domain/characters/morwen/frog";
import { harmGround, seizableTiles, spellGround } from "@/game/domain/characters/zarek/ground";
import type { MatchStore } from "../../model/matchStore";
import { CARD_CATALOG } from "@/game/domain/cards/catalog";
import type { CardChoice } from "@/game/domain/cards/choice";
import { aimWard } from "@/game/domain/core/playerStatus";
import { BALL_REACH, danceTiles } from "@/game/domain/characters/enchantress/ball";
import { charmedBy } from "@/game/domain/characters/enchantress/charm";
import { playerColor } from "@/features/characters";
import type { PickCursor } from "../../scene/board/pickCursor";
import { isVoidHarm, voidItemName } from "../voidText";
import {
  FLAME_STEPS,
  FROG_STEPS,
  FROST_STEPS,
  FLOOD_STEP,
  VOID_SEIZE_STEP,
  WALL_STEP,
  voidReleaseStep,
  type PlacementStep,
} from "../placementText";
import type { AbilityChoice, AbilityFlow, AbilityScene, Placement } from "./types";

/** Picking tiles on the board for an ability: what's asked, where it may go, and what the picks are used as. */
interface PlacementSpec {
  title: string;
  tone: string;
  steps: readonly PlacementStep[];
  tiles: TileId[];
  confirmLabel: string;
  /** The pointer over a pickable tile. */
  cursor: PickCursor;
  /** Sends the picks: as the ability's choice, or as the Void setting something down. */
  send: (store: MatchStore, tiles: TileId[]) => void;
  /** Tiles that change with each pick (the dancer being placed), instead of `tiles` minus those picked. */
  tilesAt?: (picked: readonly TileId[]) => TileId[];
  /** Where the camera looks for the next pick. */
  focusAt?: (picked: readonly TileId[]) => TileId | undefined;
}

/** Picks used as the ability's choice. */
const activating =
  (choice: (tiles: TileId[]) => AbilityChoice) =>
  (store: MatchStore, tiles: TileId[]): void =>
    store.activateAbility(choice(tiles));

export function placementOf(placement: Placement, scene: AbilityScene): PlacementSpec {
  const { board, view, player } = scene;
  if (typeof placement === "object")
    return "release" in placement ? releaseOf(placement, scene) : danceOf(scene, placement);
  switch (placement) {
    case "dance":
      return danceOf(scene, null);
    case "flood":
      return {
        title: "Reino Submerso",
        tone: "text-cyan-300",
        steps: [FLOOD_STEP],
        tiles: board.tiles
          .map(({ id }) => id)
          .filter((tile) => floodable(board, tile) && !view.floodedTiles.includes(tile)),
        confirmLabel: "Alagar casa",
        cursor: "flood",
        send: (store, [tile]) => {
          if (tile !== undefined) store.floodTile(tile);
        },
      };
    case "flames":
      return {
        title: "Chamas Eternas",
        tone: "text-orange-400",
        steps: FLAME_STEPS,
        tiles: flammableTiles(board, player.position, [
          ...view.blackFlames.map((flame) => flame.tile),
          ...view.scarletFlames.map((flame) => flame.tile),
          ...frozenTiles(view.winter, board.startTile),
        ]),
        confirmLabel: "Incendiar",
        cursor: "flames",
        send: activating((flameTiles) => ({ power: "flames", flameTiles })),
      };
    case "frost":
      return {
        title: "Inverno Eterno",
        tone: "text-sky-300",
        steps: FROST_STEPS,
        tiles: freezableTiles(
          board,
          player.position,
          view.winter,
          view.enchantedTiles,
          view.scarletFlames.map((flame) => flame.tile),
        ),
        confirmLabel: "Congelar",
        cursor: "frost",
        send: activating((frostTiles) => ({ frostTiles })),
      };
    case "wall":
      return {
        title: "Muralha Tectônica",
        tone: "text-amber-500",
        steps: [WALL_STEP],
        tiles: wallableTiles(board, view.players, view.elementals),
        confirmLabel: "Erguer muralha",
        cursor: "wall",
        send: activating(([wallTile]) => ({ element: "earth", wallTile })),
      };
    case "frogs": {
      const lilies = freeLilies(board, view.beasts);
      return {
        title: "Sapos",
        tone: "text-lime-400",
        steps: FROG_STEPS.slice(0, Math.min(frogRoom(view.beasts, player.id), lilies.length)),
        tiles: lilies,
        confirmLabel: "Chamar",
        cursor: "frogs",
        send: activating((frogTiles) => ({ beast: "frog", frogTiles })),
      };
    }
    case "seize":
      return {
        title: "O Vazio toma",
        tone: "text-violet-300",
        steps: [VOID_SEIZE_STEP],
        // Another's spell, on the main path or in hell (Zarek's own aren't his to absorb).
        tiles: seizableTiles({ ...view, board }, player.id),
        confirmLabel: "Tomar",
        cursor: "void",
        send: activating(([seizeTile]) => ({ seizeTile })),
      };
  }
}

/** Zarek sets down the Void's `release`th item: a harm opens a rift after the tile, a spell lands on it. */
function releaseOf({ release, doubled }: { release: number; doubled: boolean }, scene: AbilityScene): PlacementSpec {
  const { board, view, player } = scene;
  const item = player.zarek.hold[release];
  const harm = item !== undefined && isVoidHarm(item);
  const name = item ? voidItemName(item) : "";
  return {
    title: harm ? "Abrir fenda" : "Soltar do Vazio",
    tone: "text-violet-300",
    steps: [voidReleaseStep(name, harm, doubled)],
    tiles: !item ? [] : harm ? harmGround({ ...view, board }) : spellGround({ ...view, board }),
    confirmLabel: harm ? "Abrir fenda" : "Soltar",
    cursor: "void",
    send: (store, [tile]) => {
      if (tile !== undefined) store.placeVoid(release, tile, doubled);
    },
  };
}

/**
 * The Crimson Ball (or the Grand Ball card): one pick per dancer, among the tiles within reach of them, the camera
 * on each in turn; their own tile means they stay put.
 */
function danceOf(
  { board, view, player }: AbilityScene,
  card: { grandBall: string; choice: CardChoice } | null,
): PlacementSpec {
  const reach = card ? (CARD_CATALOG.grandBall.danceReach ?? BALL_REACH) : BALL_REACH;
  const dancers = card
    ? rivalsOf(view.players, player.id).filter((other) => !aimWard(other) || other.charm?.by === player.id)
    : charmedBy(view.players, player.id);
  const reachOf = (index: number) => {
    const dancer = dancers[index];
    return dancer ? danceTiles(board, dancer, reach) : [];
  };
  return {
    title: card ? "Grande Baile" : "Baile Carmesim",
    tone: "text-rose-400",
    steps: dancers.map((dancer) => ({
      name: dancer.name,
      effect: `Até ${reach} casas à frente ou atrás; a própria casa: fica`,
      tone: "bg-rose-700",
      color: playerColor(dancer.id),
      tag: dancer.name,
    })),
    tiles: [...new Set(dancers.flatMap((_, index) => reachOf(index).map((option) => option.tile)))],
    confirmLabel: card ? "Começar o baile" : "Dançar",
    cursor: "dance",
    tilesAt: (picked) => reachOf(picked.length).map((option) => option.tile),
    focusAt: (picked) => (dancers[picked.length] ?? dancers.at(-1))?.position,
    send: (store, tiles) => {
      const dance = dancers.map((dancer, index) => ({
        targetId: dancer.id,
        steps: reachOf(index).find((option) => option.tile === tiles[index])?.steps ?? 0,
      }));
      if (card) store.playCard(card.grandBall, { ...card.choice, dance });
      else store.activateAbility({ dance });
    },
  };
}

/** O Vazio: from the button only once idle long enough, to take over a spell on the board. */
export const theVoid: AbilityFlow = { start: () => "seize" };

/** Florescimento Feérico: snow on the harm ahead; once Eternal Winter has begun, ice on tiles she picks. */
export const fairyBloom: AbilityFlow = { start: ({ view }) => (view.winter ? "frost" : null) };
