// @vitest-environment jsdom
import { ANA, logIn, Refusal, server, show } from "@/testing/screen";
import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ReplayScreen } from "./ReplayScreen";

const rules = vi.hoisted(() => ({ same: true }));
vi.mock("../model/playable", () => ({ replaysTheSame: () => rules.same }));
vi.mock("@/features/match/model/replay", () => ({
  startReplay: () => ({
    stop: () => {},
    store: { subscribe: () => () => {}, getSnapshot: () => VIEW, board: {}, release: () => {} },
  }),
}));
const VIEW = vi.hoisted(() => ({}));
vi.mock("@/features/match/hooks/useGameAudio", () => ({ useGameAudio: () => ({ sounds: {} }) }));
vi.mock("@/features/match/hooks/useMatchAudio", () => ({ useMatchAudio: () => {} }));
vi.mock("@/features/match/ui/screen/usePreloadedRoster", () => ({ usePreloadedRoster: () => {} }));
vi.mock("@/features/match/ui/hud/LoadingCurtain", () => ({ LoadingCurtain: () => <p>Carregando</p> }));
vi.mock("@/features/match/ui/screen/MatchTable", () => ({
  MatchTable: ({ children }: { children: React.ReactNode }) => <main>{children}</main>,
}));

describe("ReplayScreen", () => {
  beforeEach(async () => {
    rules.same = true;
    await logIn(ANA);
    server.on("GET /matches/m1/replay", {
      match: { id: "m1", board: "training", map: "island", winner_id: "p1" },
      recording: { opening: { players: [{ id: "p1:morwen", name: "Ana" }] }, commands: [] },
    });
  });

  it("plays the match, with a way out", async () => {
    show(<ReplayScreen matchId="m1" />);
    expect((await screen.findByRole("link", { name: /sair/ })).getAttribute("href")).toBe("/perfil");
  });

  it("says when the rules changed since", async () => {
    rules.same = false;
    show(<ReplayScreen matchId="m1" />);
    expect((await screen.findByRole("alert")).textContent).toContain("regras do jogo mudaram");
  });

  it("says when the match isn't theirs to watch", async () => {
    server.on("GET /matches/m1/replay", new Refusal("UNKNOWN_MATCH", 404));
    show(<ReplayScreen matchId="m1" />);
    expect((await screen.findByRole("alert")).textContent).toContain("não foi encontrada");
  });
});
