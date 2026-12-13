import { describe, expect, it, vi } from "vitest";
import { CLASSIC_BOARD } from "@/game/domain/board/presets";
import { createGame } from "@/game/domain/core/engine";
import { freezableTiles } from "@/game/domain/characters/fairy/winter";
import { flammableTiles } from "@/game/domain/characters/kage/flames";
import { harmGround, seizableTiles, spellGround } from "@/game/domain/characters/zarek/ground";
import type { VoidItem } from "@/game/domain/characters/zarek/types";
import type { Player } from "@/game/domain/types";
import type { MatchStore } from "../../model/matchStore";
import { createInitialView, type MatchView } from "../../model/matchView";
import { FLAME_STEPS, FROST_STEPS, FLOOD_STEP, VOID_SEIZE_STEP } from "../placementText";
import { fairyBloom, placementOf, theVoid } from "./placements";
import type { AbilityScene } from "./types";
import { itemAt } from "@/features/shared/collections/items";

function sceneWith(patch: { player?: Partial<Player>; view?: Partial<MatchView> } = {}): AbilityScene {
  const state = createGame(
    CLASSIC_BOARD,
    [
      { id: "p1", name: "Aria" },
      { id: "p2", name: "Bran" },
    ],
    { seed: 1 },
  );
  const view = { ...createInitialView(state), ...patch.view };
  const player = { ...itemAt(state.players, 0), position: 5, ...patch.player };
  return { board: state.board, view, player };
}

function fakeStore() {
  const activateAbility = vi.fn();
  const placeVoid = vi.fn();
  return { store: { activateAbility, placeVoid } as unknown as MatchStore, activateAbility, placeVoid };
}

describe("placementOf", () => {
  it("dance: each charmed opponent's tiles within reach, camera on them, sent as steps", () => {
    const charmed = (view: MatchView) =>
      view.players.map((player) =>
        player.id === "p2" ? { ...player, position: 12, charm: { by: "p1", rounds: 2, dizzy: false } } : player,
      );
    const base = sceneWith();
    const scene = { ...base, view: { ...base.view, players: charmed(base.view) } };
    const spec = placementOf("dance", scene);
    expect(spec.steps.map((step) => step.tag)).toEqual(["Bran"]);
    expect(spec.tilesAt?.([])).toEqual([8, 9, 10, 11, 12, 13, 14, 15, 16]);
    expect(spec.focusAt?.([])).toBe(12);

    const { store, activateAbility } = fakeStore();
    spec.send(store, [9]);
    expect(activateAbility).toHaveBeenCalledWith({ dance: [{ targetId: "p2", steps: -3 }] });
  });

  it("flood: dry main-path tiles, sent as a flood", () => {
    const scene = sceneWith({ view: { floodedTiles: [4] } });
    const spec = placementOf("flood", scene);
    expect(spec.steps).toEqual([FLOOD_STEP]);
    expect(spec.tiles).not.toContain(4);
    expect(spec.tiles).toContain(6);
  });

  it("flames: free main tiles, sent with the flames power", () => {
    const scene = sceneWith();
    const spec = placementOf("flames", scene);
    expect(spec.steps).toBe(FLAME_STEPS);
    expect(spec.tiles).toEqual(flammableTiles(scene.board, 5, []));

    const { store, activateAbility } = fakeStore();
    spec.send(store, [8, 9]);
    expect(activateAbility).toHaveBeenCalledWith({ power: "flames", flameTiles: [8, 9] });
  });

  it("flames: skips tiles already burning", () => {
    const [burning] = placementOf("flames", sceneWith()).tiles;
    const scene = sceneWith({
      view: { blackFlames: [{ tile: burning }] as unknown as MatchView["blackFlames"] },
    });
    expect(placementOf("flames", scene).tiles).not.toContain(burning);
  });

  it("frost: tiles the winter can still take, sent as frostTiles", () => {
    const winter = { owner: "p1", frontier: 0, iced: [] };
    const scene = sceneWith({ view: { winter } });
    const spec = placementOf("frost", scene);
    expect(spec.steps).toBe(FROST_STEPS);
    expect(spec.tiles).toEqual(freezableTiles(scene.board, 5, winter, scene.view.enchantedTiles, []));

    const { store, activateAbility } = fakeStore();
    spec.send(store, [10]);
    expect(activateAbility).toHaveBeenCalledWith({ frostTiles: [10] });
  });

  it("seize: another's spell, sent as the first picked tile", () => {
    const scene = sceneWith();
    const spec = placementOf("seize", scene);
    expect(spec.steps).toEqual([VOID_SEIZE_STEP]);
    expect(spec.cursor).toBe("void");
    expect(spec.tiles).toEqual(seizableTiles({ ...scene.view, board: scene.board }, "p1"));

    const { store, activateAbility } = fakeStore();
    spec.send(store, [12, 13]);
    expect(activateAbility).toHaveBeenCalledWith({ seizeTile: 12 });
  });

  describe("releasing from the Void", () => {
    const trap: VoidItem = { kind: "trap", back: 3 };
    const flame: VoidItem = { kind: "flame" };

    it("a harm opens a rift on harm ground", () => {
      const scene = sceneWith({ player: { zarek: { hold: [flame, trap], idle: 0 } } });
      const spec = placementOf({ release: 1, doubled: false }, scene);
      expect(spec.title).toBe("Abrir fenda");
      expect(spec.tiles).toEqual(harmGround({ ...scene.view, board: scene.board }));

      const { store, placeVoid } = fakeStore();
      spec.send(store, [14, 15]);
      expect(placeVoid).toHaveBeenCalledWith(1, 14, false);
    });

    it("a spell lands on spell ground, keeping the doubled flag", () => {
      const scene = sceneWith({ player: { zarek: { hold: [flame], idle: 0 } } });
      const spec = placementOf({ release: 0, doubled: true }, scene);
      expect(spec.title).toBe("Soltar do Vazio");
      expect(spec.tiles).toEqual(spellGround({ ...scene.view, board: scene.board }));

      const { store, placeVoid } = fakeStore();
      spec.send(store, [4]);
      expect(placeVoid).toHaveBeenCalledWith(0, 4, true);
    });

    it("an empty slot offers no tiles", () => {
      const spec = placementOf({ release: 2, doubled: false }, sceneWith({ player: { zarek: { hold: [], idle: 0 } } }));
      expect(spec.tiles).toEqual([]);
    });
  });
});

describe("placement flows", () => {
  it("start straight on the board", () => {
    const scene = sceneWith();
    expect(theVoid.start(scene)).toBe("seize");
  });

  it("fairy bloom picks ice only once Eternal Winter has begun", () => {
    expect(fairyBloom.start(sceneWith())).toBeNull();
    const winter = { owner: "p1", frontier: 0, iced: [] };
    expect(fairyBloom.start(sceneWith({ view: { winter } }))).toBe("frost");
  });
});
