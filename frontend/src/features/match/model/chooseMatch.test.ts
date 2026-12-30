// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { saveMatch } from "@/features/shared/savedMatch";
import type { MatchRecording } from "@/game/application/replayGameClient";
import { chooseMatch, type AskedSetup } from "./chooseMatch";

const ASKED: AskedSetup = {
  boardId: "training",
  mapId: "island",
  characters: ["seraphiel", "archer"],
  bots: [1],
  hourglass: true,
};
const RECORDING = { opening: {}, commands: [] } as unknown as MatchRecording;

describe("chooseMatch", () => {
  beforeEach(() => window.localStorage.clear());

  it("goes on with the saved match, even with a character locked since", () => {
    saveMatch(ASKED, RECORDING);
    expect(chooseMatch(ASKED, true, 0)).toEqual({ setup: ASKED, saved: RECORDING });
  });

  it("never deals a locked character into a new match, not even from a link to resume one", () => {
    const fresh = { setup: { ...ASKED, characters: ["morwen", "archer"] }, saved: null };
    expect(chooseMatch(ASKED, true, 0)).toEqual(fresh);
    saveMatch(ASKED, RECORDING);
    expect(chooseMatch(ASKED, false, 0)).toEqual(fresh);
    expect(chooseMatch({ ...ASKED, boardId: "other" }, true, 0).saved).toBeNull();
  });

  it("leaves everyone in when nothing is locked", () => {
    expect(chooseMatch(ASKED, true, null)).toEqual({ setup: ASKED, saved: null });
  });
});
