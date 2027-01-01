// @vitest-environment jsdom
import { ANA, GUEST, logIn, Refusal, router, server, show } from "@/testing/screen";
import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PlayedMatch } from "../api";
import { ProfileScreen } from "./ProfileScreen";

vi.mock("next/navigation", () => ({ useRouter: () => router }));

const played = (id: string, won: boolean): PlayedMatch => ({
  id,
  board: "training",
  map: "island",
  finished_at: "2026-12-19T20:00:00Z",
  winner_id: won ? "p1" : "p2",
  players: [
    { player_id: "p1", name: "Ana", character: "morwen", team: null, is_bot: false, is_me: true, won },
    { player_id: "p2", name: "Bia", character: "monk", team: null, is_bot: false, is_me: false, won: !won },
  ],
});

describe("ProfileScreen", () => {
  beforeEach(async () => {
    await logIn(ANA);
    server
      .on("GET /me/stats", { played: 2, won: 1, characters: [{ character: "morwen", played: 2, won: 1 }] })
      .on("GET /me/matches", [played("m2", true), played("m1", false)])
      .on("GET /ranking", [
        { name: "Bia", played: 5, won: 3, is_me: false },
        { name: "Ana", played: 2, won: 1, is_me: true },
      ]);
  });

  it("shows the record, the matches with their replays and the ranking", async () => {
    show(<ProfileScreen />);
    expect(await screen.findByText("1 vitória em 2 partidas")).toBeDefined();
    const history = within(await screen.findByRole("region", { name: "Últimas partidas" }));
    const [last, first] = await history.findAllByRole("listitem");
    expect(within(last!).getByText("Vitória")).toBeDefined();
    expect(within(first!).getByText("Derrota")).toBeDefined();
    expect(within(last!).getByRole("link").getAttribute("href")).toBe("/replay?partida=m2");
    const ranking = within(await screen.findByRole("region", { name: "Ranking" }));
    expect(ranking.getAllByRole("listitem").map(({ textContent }) => textContent)).toEqual([
      "1Bia3 vitórias em 5",
      "2Ana1 vitória em 2",
    ]);
  });

  it("renames, and has nothing to save until the name changes", async () => {
    server.on("PATCH /me", { ...ANA, name: "Aninha" });
    const { user } = show(<ProfileScreen />);
    const save = screen.getByRole<HTMLButtonElement>("button", { name: "Salvar" });
    expect(save.disabled).toBe(true);
    await user.type(screen.getByRole("textbox", { name: /Nome na mesa/ }), "nha");
    await user.click(save);
    expect(server.sentTo("PATCH /me")).toEqual([{ name: "Ananha" }]);
  });

  it("keeps the page when a name is refused", async () => {
    server.on("PATCH /me", new Refusal("TOO_MANY_ATTEMPTS", 429));
    const { user } = show(<ProfileScreen />);
    await user.type(screen.getByRole("textbox", { name: /Nome na mesa/ }), "x");
    await user.click(screen.getByRole("button", { name: "Salvar" }));
    expect((await screen.findByRole("alert")).textContent).toContain("Muitas tentativas");
  });

  it("logs out back to the account form", async () => {
    server.on("POST /auth/logout", undefined);
    const { user } = show(<ProfileScreen />);
    await user.click(screen.getByRole("button", { name: "Sair da conta" }));
    expect(await screen.findByRole("button", { name: "Jogar agora" })).toBeDefined();
  });

  it("offers a guest an account, and not a way out that would lose everything", async () => {
    await logIn(GUEST);
    server.on("GET /ranking", []).on("GET /me/matches", []);
    show(<ProfileScreen />);
    expect(await screen.findByRole("button", { name: "Criar conta" })).toBeDefined();
    expect(screen.queryByRole("button", { name: "Sair da conta" })).toBeNull();
    expect(await screen.findByText("Nenhuma partida online terminada ainda.")).toBeDefined();
    expect(screen.queryByRole("region", { name: "Ranking" })).toBeNull();
  });

  it("offers an old account the link to the Organizador, until it's linked", async () => {
    server.on("GET /auth/ways", { organizador: true });
    const { unmount } = show(<ProfileScreen />);
    expect(await screen.findByRole("button", { name: "Ligar ao Organizador" })).toBeDefined();
    unmount();
    await logIn({ ...ANA, email: null, has_organizador: true });
    show(<ProfileScreen />);
    expect(await screen.findByText(/ligado ao Organizador/)).toBeDefined();
    expect(await screen.findByText("1 vitória em 2 partidas")).toBeDefined();
    expect(screen.queryByRole("button", { name: "Ligar ao Organizador" })).toBeNull();
  });

  it("shows a guest the Organizador instead of a record", async () => {
    await logIn(GUEST);
    server.on("GET /auth/ways", { organizador: true }).on("GET /ranking", []);
    show(<ProfileScreen />);
    expect(await screen.findByRole("button", { name: "Entrar com o Organizador" })).toBeDefined();
    expect(screen.queryByRole("region", { name: "Últimas partidas" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Criar conta" })).toBeNull();
  });
});
