// @vitest-environment jsdom
import { ANA, logIn, Refusal, router, server, show } from "@/testing/screen";
import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { preferences } from "@/features/settings/preferences";
import type { Room, RoomSeat } from "../api";
import { RoomScreen } from "./RoomScreen";

vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/features/menu/stage/LazyCharacterStage", () => ({
  LazyCharacterStage: ({ characterId }: { characterId: string }) => <p data-testid="stage">{characterId}</p>,
}));
// The match is the 3D board: here it only matters that the lobby gives way to it.
vi.mock("next/dynamic", () => ({ default: () => () => <p>Partida</p> }));

const seat = (id: string, change: Partial<RoomSeat> = {}): RoomSeat => ({
  id,
  name: id,
  character: "witch",
  is_bot: false,
  is_host: false,
  is_me: false,
  ready: true,
  ...change,
});
const ME = seat("Ana", { is_me: true, is_host: true });
const BOT = seat("bot", { name: null, is_bot: true, character: "monk" });

const room = (change: Partial<Room> = {}): Room => ({
  code: "ABCD",
  kind: "online",
  status: "lobby",
  board: "training",
  map: "island",
  is_public: false,
  hourglass: true,
  is_host: true,
  is_member: true,
  seats: [ME, BOT],
  ...change,
});

const button = (name: string | RegExp) => screen.findByRole<HTMLButtonElement>("button", { name });

describe("RoomScreen", () => {
  beforeEach(() => logIn(ANA));

  it("a link without a code leads back to the rooms", () => {
    show(<RoomScreen code={null} />);
    expect(screen.getByRole("link", { name: "Ver as salas" }).getAttribute("href")).toBe("/online");
  });

  it("says when the room doesn't exist anymore", async () => {
    server.on("GET /rooms/ABCD", new Refusal("UNKNOWN_ROOM", 404));
    show(<RoomScreen code="ABCD" />);
    expect((await screen.findByRole("alert")).textContent).toContain("não existe mais");
  });

  it("a visitor sees who is there and joins with their character", async () => {
    preferences.players.set("archer");
    server.on("GET /rooms/ABCD", room({ is_member: false, is_host: false }));
    server.on("POST /rooms/ABCD/join", room());
    const { user } = show(<RoomScreen code="ABCD" />);
    expect(await screen.findByText("Na sala: Ana, bot.")).toBeDefined();
    server.on("GET /rooms/ABCD", room());
    await user.click(await button("Entrar na sala"));
    expect(server.sentTo("POST /rooms/ABCD/join")).toEqual([{ character: "archer" }]);
    expect(await button("Começar")).toBeDefined();
  });

  it("a visitor can't join a match under way", async () => {
    server.on("GET /rooms/ABCD", room({ is_member: false, status: "playing" }));
    show(<RoomScreen code="ABCD" />);
    expect(await screen.findByText("A partida desta sala já começou.")).toBeDefined();
    expect(screen.queryByRole("button", { name: "Entrar na sala" })).toBeNull();
  });

  it("gives way to the match once it starts", async () => {
    server.on("GET /rooms/ABCD", room({ status: "playing" }));
    show(<RoomScreen code="ABCD" />);
    expect(await screen.findByText("Partida")).toBeDefined();
  });
});

describe("RoomLobby", () => {
  beforeEach(() => logIn(ANA));

  it("the host starts only with two seats, all ready", async () => {
    server.on("GET /rooms/ABCD", room({ seats: [ME] }));
    const { unmount } = show(<RoomScreen code="ABCD" />);
    expect((await button("Começar")).disabled).toBe(true);
    expect(screen.getByText(/adicione um bot/)).toBeDefined();
    unmount();
    server.on("GET /rooms/ABCD", room({ seats: [ME, seat("Bia", { ready: false })] }));
    const waiting = show(<RoomScreen code="ABCD" />);
    expect((await button("Começar")).disabled).toBe(true);
    expect(screen.getByText("Falta 1 jogador ficar pronto.")).toBeDefined();
    waiting.unmount();
    server.on("GET /rooms/ABCD", room()).on("POST /rooms/ABCD/start", room({ status: "playing" }));
    const { user } = show(<RoomScreen code="ABCD" />);
    await user.click(await button("Começar"));
    expect(server.sentTo("POST /rooms/ABCD/start")).toHaveLength(1);
  });

  it("the host manages bots, players, board, map and the switches", async () => {
    server.on("GET /rooms/ABCD", room());
    for (const route of ["POST /rooms/ABCD/bots", "DELETE /rooms/ABCD/seats/bot", "PATCH /rooms/ABCD"]) {
      server.on(route, room());
    }
    server.on("PATCH /rooms/ABCD/bots/bot", room()).on("PATCH /rooms/ABCD/me", room());
    const { user } = show(<RoomScreen code="ABCD" />);
    await user.click(await button("Bot"));
    expect(server.sentTo("POST /rooms/ABCD/bots")).toEqual([{ character: "witch" }]);

    await user.click(await button(/Computador/));
    expect(screen.getByRole("heading", { name: "Personagem do bot" })).toBeDefined();
    await user.click(screen.getByRole("radio", { name: /Arqueira|Archer|Lyra/i }));
    expect(server.sentTo("PATCH /rooms/ABCD/bots/bot")).toEqual([{ character: "archer" }]);
    expect(server.sentTo("PATCH /rooms/ABCD/me")).toEqual([]);

    await user.click(await button("Tirar o bot da sala"));
    expect(server.sentTo("DELETE /rooms/ABCD/seats/bot")).toHaveLength(1);
    await user.click(screen.getByRole("switch", { name: /Ampulheta/ }));
    await user.click(screen.getByRole("switch", { name: /Sala privada/ }));
    expect(server.sentTo("PATCH /rooms/ABCD")).toEqual([{ hourglass: false }, { is_public: true }]);
  });

  it("your own pick is remembered for the next room", async () => {
    preferences.players.set("witch,monk");
    server.on("GET /rooms/ABCD", room()).on("PATCH /rooms/ABCD/me", room());
    const { user } = show(<RoomScreen code="ABCD" />);
    await user.click(await screen.findByRole("radio", { name: /Arqueira|Archer|Lyra/i }));
    expect(server.sentTo("PATCH /rooms/ABCD/me")).toEqual([{ character: "archer" }]);
    expect(preferences.players.get()).toBe("archer,monk");
  });

  it("a guest of the room only gets ready", async () => {
    const me = seat("Ana", { is_me: true, ready: false });
    server.on("GET /rooms/ABCD", room({ is_host: false, seats: [seat("Bia", { is_host: true }), me] }));
    server.on("PATCH /rooms/ABCD/me", room());
    const { user } = show(<RoomScreen code="ABCD" />);
    await user.click(await button("Estou pronto"));
    expect(server.sentTo("PATCH /rooms/ABCD/me")).toEqual([{ ready: true }]);
    for (const name of ["Começar", "Bot", "Tirar Bia da sala"]) {
      expect(screen.queryByRole("button", { name })).toBeNull();
    }
  });

  it("leaving goes back to the rooms", async () => {
    server.on("GET /rooms/ABCD", room()).on("POST /rooms/ABCD/leave", undefined);
    const { user } = show(<RoomScreen code="ABCD" />);
    await user.click(await button("Sair"));
    expect(router.push).toHaveBeenCalledWith("/online");
  });

  it("copies the link of the room", async () => {
    server.on("GET /rooms/ABCD", room());
    const { user } = show(<RoomScreen code="ABCD" />);
    await user.click(await button(/ABCD/));
    expect(await navigator.clipboard.readText()).toBe("ABCD");
    await user.click(await button("Copiar link da sala"));
    expect(await navigator.clipboard.readText()).toBe(`${window.location.origin}/sala?codigo=ABCD`);
    expect(await button("Link copiado!")).toBeDefined();
  });
});
