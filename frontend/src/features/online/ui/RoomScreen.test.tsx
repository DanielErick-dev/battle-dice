// @vitest-environment jsdom
import { ANA, logIn, Refusal, router, server, show } from "@/testing/screen";
import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { preferences } from "@/features/settings/preferences";
import type { Room, RoomSeat } from "../api";
import { RoomScreen } from "./RoomScreen";

vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("../camp/LazyCamp", () => ({ LazyCamp: () => null }));
// The match is the 3D board: here it only matters that the lobby gives way to it.
vi.mock("next/dynamic", () => ({ default: () => () => <p>Partida</p> }));

const seat = (id: string, change: Partial<RoomSeat> = {}): RoomSeat => ({
  id,
  user_id: change.is_bot ? null : id,
  has_account: !change.is_bot,
  name: id,
  character: "morwen",
  look: null,
  is_bot: false,
  is_host: false,
  is_me: false,
  is_mine: change.is_me ?? false,
  companion_of: null,
  ready: true,
  team: null,
  emote: null,
  emote_at: null,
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
  team_size: 0,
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
    expect(server.sentTo("POST /rooms/ABCD/join")).toEqual([{ character: "archer", look: null }]);
    expect(await button("Acenar")).toBeDefined();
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

  it("says what is missing, and starts by itself once everyone is ready", async () => {
    server.on("GET /rooms/ABCD", room({ seats: [ME] }));
    const { unmount } = show(<RoomScreen code="ABCD" />);
    expect(await screen.findByText(/adicione um bot/)).toBeDefined();
    expect(screen.queryByRole("button", { name: "Começar" })).toBeNull();
    unmount();
    server.on("GET /rooms/ABCD", room({ seats: [ME, seat("Bia", { ready: false })] }));
    show(<RoomScreen code="ABCD" />);
    expect(await screen.findByText("Falta 1 jogador ficar pronto. A partida começa sozinha.")).toBeDefined();
    expect(screen.queryByRole("button", { name: "Começar" })).toBeNull();
  });

  it("the host starts a table completed after everyone was ready", async () => {
    server.on("GET /rooms/ABCD", room()).on("POST /rooms/ABCD/start", room({ status: "playing" }));
    const { user } = show(<RoomScreen code="ABCD" />);
    await user.click(await button("Começar"));
    expect(server.sentTo("POST /rooms/ABCD/start")).toHaveLength(1);
  });

  it("in duos, waits for full teams and lets people change sides", async () => {
    const seats = [seat("Ana", { is_me: true, is_host: true, team: 0 }), { ...BOT, team: 1 }];
    server.on("GET /rooms/ABCD", room({ team_size: 2, seats }));
    for (const route of ["PATCH /rooms/ABCD", "PATCH /rooms/ABCD/me", "PATCH /rooms/ABCD/bots/bot"]) {
      server.on(route, room());
    }
    const { user } = show(<RoomScreen code="ABCD" />);
    expect(await screen.findByText(/completar os times: 2/)).toBeDefined();
    expect(screen.queryByRole("button", { name: "Começar" })).toBeNull();
    await user.click(screen.getAllByRole("button", { name: "Entrar neste time" })[0]!);
    expect(server.sentTo("PATCH /rooms/ABCD/me")).toEqual([{ team: 1 }]);
    await user.click(await button("Passar o bot para outro time"));
    expect(server.sentTo("PATCH /rooms/ABCD/bots/bot")).toEqual([{ team: 2 }]);
    await user.click(screen.getByRole("radio", { name: "Trios" }));
    expect(server.sentTo("PATCH /rooms/ABCD")).toEqual([{ team_size: 3 }]);
  });

  it("makes gestures, the Enchantress her own too", async () => {
    server.on("GET /rooms/ABCD", room({ seats: [{ ...ME, character: "enchantress" }, BOT] }));
    server.on("PATCH /rooms/ABCD/me", room());
    const { user } = show(<RoomScreen code="ABCD" />);
    await user.click(await button("Mandar beijo"));
    expect(server.sentTo("PATCH /rooms/ABCD/me")).toEqual([{ emote: "kiss" }]);
  });

  it("the host manages bots, players, board, map and the switches", async () => {
    server.on("GET /rooms/ABCD", room());
    for (const route of ["POST /rooms/ABCD/bots", "DELETE /rooms/ABCD/seats/bot", "PATCH /rooms/ABCD"]) {
      server.on(route, room());
    }
    server.on("PATCH /rooms/ABCD/bots/bot", room()).on("PATCH /rooms/ABCD/me", room());
    const { user } = show(<RoomScreen code="ABCD" />);
    await user.click(await button("Bot"));
    expect(server.sentTo("POST /rooms/ABCD/bots")).toEqual([{ character: "morwen" }]);

    await user.click(await button(/Computador/));
    expect(screen.getByRole("heading", { name: "Personagem do bot" })).toBeDefined();
    await user.click(screen.getByRole("radio", { name: /Arqueira|Archer|Lyra/i }));
    expect(server.sentTo("PATCH /rooms/ABCD/bots/bot")).toEqual([{ character: "archer", look: null }]);
    expect(server.sentTo("PATCH /rooms/ABCD/me")).toEqual([]);

    await user.click(await button("Tirar o bot da sala"));
    expect(server.sentTo("DELETE /rooms/ABCD/seats/bot")).toHaveLength(1);
    await user.click(screen.getByRole("switch", { name: /Ampulheta/ }));
    await user.click(screen.getByRole("switch", { name: /Sala privada/ }));
    expect(server.sentTo("PATCH /rooms/ABCD")).toEqual([{ hourglass: false }, { is_public: true }]);
  });

  it("your own pick is remembered for the next room", async () => {
    preferences.players.set("morwen,monk");
    server.on("GET /rooms/ABCD", room()).on("PATCH /rooms/ABCD/me", room());
    const { user } = show(<RoomScreen code="ABCD" />);
    await user.click(await screen.findByRole("radio", { name: /Arqueira|Archer|Lyra/i }));
    expect(server.sentTo("PATCH /rooms/ABCD/me")).toEqual([{ character: "archer", look: null }]);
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

describe("a friend on this computer", () => {
  beforeEach(() => logIn(ANA));
  const FRIEND = seat("Caio", { character: "monk", companion_of: "Ana", is_mine: true });

  it("sits down with only a name", async () => {
    server.on("GET /rooms/ABCD", room({ is_host: false })).on("POST /rooms/ABCD/companions", room());
    const { user } = show(<RoomScreen code="ABCD" />);
    await user.click(await button("Jogador neste computador"));
    expect((await button("Adicionar")).disabled).toBe(true);
    await user.type(screen.getByRole("textbox", { name: "Nome de quem vai jogar com você" }), " Caio ");
    await user.click(await button("Adicionar"));
    expect(server.sentTo("POST /rooms/ABCD/companions")).toEqual([{ name: "Caio", character: "morwen", look: null }]);
  });

  it("is moved and taken out by whoever's screen it is, host or not", async () => {
    const seats = [{ ...ME, is_host: false, team: 0 }, seat("Bia", { is_host: true, team: 1 }), { ...FRIEND, team: 1 }];
    server.on("GET /rooms/ABCD", room({ is_host: false, team_size: 2, seats }));
    server.on("PATCH /rooms/ABCD/companions/Caio", room()).on("DELETE /rooms/ABCD/seats/Caio", room());
    const { user } = show(<RoomScreen code="ABCD" />);
    expect(await screen.findByText("(nesta tela)")).toBeDefined();
    expect(screen.getByText(/É melhor ficarem no mesmo time/)).toBeDefined();
    await user.click(await button("Passar Caio para outro time"));
    expect(server.sentTo("PATCH /rooms/ABCD/companions/Caio")).toHaveLength(1);
  });

  it("isn't counted apart among those still to be ready", async () => {
    const waiting = { ready: false, companion_of: "Bia" };
    server.on("GET /rooms/ABCD", room({ seats: [ME, seat("Bia", { ready: false }), seat("Duda", waiting)] }));
    show(<RoomScreen code="ABCD" />);
    expect(await screen.findByText("Falta 1 jogador ficar pronto. A partida começa sozinha.")).toBeDefined();
    expect(screen.getByText("(na tela de Bia)")).toBeDefined();
  });
});
