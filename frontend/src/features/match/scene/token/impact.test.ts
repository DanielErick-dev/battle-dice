import { describe, expect, it } from "vitest";
import { createHitTracker, FLINCH_SECONDS, flinchAt, flinchFor, freezeSeconds, REST } from "./impact";

const hard = { strength: 1, recoil: true };

describe("taking a hit", () => {
  it("freezes for a split second on the hit, longer the harder it lands", () => {
    expect(flinchAt(0.01, hard).timeScale).toBeLessThan(0.1);
    expect(freezeSeconds(1)).toBeGreaterThan(freezeSeconds(0.3));
    expect(freezeSeconds(1)).toBeLessThan(0.2);
    expect(flinchAt(freezeSeconds(1) + 0.01, hard).timeScale).toBe(1);
  });

  it("snaps back on the hit frame, flashing, then springs upright", () => {
    const hit = flinchAt(0.01, hard);
    expect(hit.lean).toBeGreaterThan(0.3);
    expect(hit.flash).toBe(1);
    expect(hit.stagger).toBeGreaterThan(0);
    const later = flinchAt(freezeSeconds(1) + 0.4, hard);
    expect(Math.abs(later.lean)).toBeLessThan(hit.lean * 0.15);
    expect(flinchAt(freezeSeconds(1) + FLINCH_SECONDS + 0.01, hard)).toBe(REST);
  });

  it("only freezes the one dealing a blast", () => {
    const dealt = flinchAt(0.01, { strength: 1, recoil: false });
    expect(dealt.timeScale).toBeLessThan(0.1);
    expect(dealt.lean).toBe(0);
    expect(dealt.flash).toBe(0);
  });

  it("flinches less from a lighter hit", () => {
    expect(flinchAt(0.01, { strength: 0.4, recoil: true }).lean).toBeLessThan(flinchAt(0.01, hard).lean);
  });
});

describe("following hits as they come", () => {
  it("starts a flinch on each new hit and lets the same one play out", () => {
    const tracker = createHitTracker();
    const trap = { id: 7, strength: 1, recoil: true };
    expect(flinchFor(tracker, null, 0)).toBe(REST);
    expect(flinchFor(tracker, trap, 1).timeScale).toBeLessThan(0.1);
    expect(flinchFor(tracker, trap, 3)).toBe(REST);
    expect(flinchFor(tracker, { ...trap, id: 8 }, 3).timeScale).toBeLessThan(0.1);
  });
});
