import { describe, expect, it } from "vitest";
import { newGame } from "@/game/domain/testing";
import { createInitialView } from "../../model/matchView/create";
import { focusFigureId, focusPoint } from "./cameraFocus";

const view = () => createInitialView(newGame({ size: 30, effects: {} }, { a: "doubleCast", b: "doubleCast" }));

describe("whose figure the camera follows live", () => {
  it("whoever plays, or whoever is moving", () => {
    expect(focusFigureId(view())).toBe("a");
    expect(focusFigureId({ ...view(), movingPlayerId: "b" })).toBe("b");
  });

  it("nobody while someone sits down to lose turns: that spot is watched instead", () => {
    const sitting = { ...view(), effect: { kind: "skipTurn" as const, playerId: "b", from: 4, to: 4 } };
    expect(focusFigureId(sitting)).toBeNull();
  });

  it("nobody during a glance: the camera watches the glanced tile", () => {
    const glancing = { ...view(), fx: { ...view().fx, glance: { tile: 7 } } };
    const layout = { position: (tile: number) => [tile, 0, 0] as [number, number, number] };
    expect(focusFigureId(glancing)).toBeNull();
    expect(focusPoint(glancing, layout as never)).toEqual([7, 0, 0]);
  });
});
