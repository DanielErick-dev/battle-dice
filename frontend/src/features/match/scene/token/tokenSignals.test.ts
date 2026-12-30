import { describe, expect, it } from "vitest";
import { CLASSIC_BOARD } from "@/game/domain/board/presets";
import { createGame } from "@/game/domain/core/engine";
import { createInitialView, type MatchView } from "../../model/matchView";
import { strongestHit, tokenSignals } from "./tokenSignals";

const base = createInitialView(createGame(CLASSIC_BOARD, [{ id: "p1", name: "Tenzai" }], { seed: 1 }));
const onTile = (tile: number, walkEnd: MatchView["walkEnd"]): MatchView => ({
  ...base,
  players: base.players.map((player) => ({ ...player, position: tile })),
  elementals: { ...base.elementals, walls: [{ tile: 5, owner: "p1", hp: 8, maxHp: 8 }] },
  walkEnd,
});
const overWall = (view: MatchView) => tokenSignals(view, view.players[0]!).overWall;

describe("crossing a stone wall", () => {
  it("happens stepping onto the wall's tile mid-walk", () => {
    expect(overWall(onTile(5, { playerId: "p1", tile: 8, seconds: 1 }))).toBe(true);
  });

  it("doesn't when the wall rises under someone standing still", () => {
    expect(overWall(onTile(5, null))).toBe(false);
  });

  it("doesn't while someone else walks", () => {
    expect(overWall(onTile(5, { playerId: "p2", tile: 8, seconds: 1 }))).toBe(false);
  });
});

describe("the Enchantress's refusal", () => {
  it("wags her finger, on her and nobody else", () => {
    const refused = (playerId: string): MatchView => ({
      ...base,
      effect: { kind: "loveRefused", playerId, from: 3, to: 3 },
    });
    const outburst = (view: MatchView) => tokenSignals(view, view.players[0]!).outburst;
    expect(outburst(refused("p1"))?.clip).toBe("refuse");
    expect(outburst(refused("p2"))).toBeNull();
  });
});

describe("a portal", () => {
  it("is dived into and come out of, from the card or a shortcut tile alike", () => {
    for (const kind of ["teleport", "portal"] as const) {
      const crossing = (tile: number) => {
        const view: MatchView = { ...onTile(tile, null), effect: { kind, playerId: "p1", from: 5, to: 10 } };
        return tokenSignals(view, view.players[0]!);
      };
      expect(crossing(5).gate?.phase).toBe("in");
      expect(crossing(10).gate?.phase).toBe("out");
      expect(crossing(5).isTeleporting).toBe(false);
    }
  });
});

describe("hits", () => {
  const withEffect = (kind: "trap" | "supernova" | "portal"): MatchView => ({
    ...base,
    effect: { kind, playerId: "p1", from: 3, to: 1 },
  });
  const hit = (view: MatchView) => tokenSignals(view, view.players[0]!).hit;

  it("strikes whoever a trap is shown over", () => {
    expect(hit(withEffect("trap"))).toMatchObject({ strength: 0.8, recoil: true });
  });

  it("only freezes the one unleashing a blast", () => {
    expect(hit(withEffect("supernova"))).toMatchObject({ recoil: false });
  });

  it("leaves harmless effects alone", () => {
    expect(hit(withEffect("portal"))).toBeNull();
  });

  it("keeps the same id while the same effect shows", () => {
    const view = withEffect("trap");
    expect(hit(view)?.id).toBe(hit(view)?.id);
  });
});

describe("the scene's strongest hit", () => {
  it("is the hit on whoever the effect strikes, or none", () => {
    expect(strongestHit({ ...base, effect: { kind: "hiddenTrap", playerId: "p1", from: 3, to: 1 } })).toMatchObject({
      strength: 1,
    });
    expect(strongestHit({ ...base, effect: { kind: "portal", playerId: "p1", from: 3, to: 9 } })).toBeNull();
  });
});

describe("Kage's jutsu", () => {
  it("is acted out by her alone", () => {
    const outburst = (playerId: string) => {
      const view: MatchView = { ...base, fx: { ...base.fx, conjuring: { id: 1, playerId, clip: "summon" } } };
      return tokenSignals(view, view.players[0]!).outburst;
    };
    expect(outburst("p1")).toEqual({ id: 6001, clip: "summon" });
    expect(outburst("p2")).toBeNull();
  });
});
