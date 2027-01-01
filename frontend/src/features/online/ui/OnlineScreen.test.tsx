// @vitest-environment jsdom
import { ANA, GUEST, logIn, Refusal, router, server, show } from "@/testing/screen";
import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { preferences } from "@/features/settings/preferences";
import { OnlineScreen } from "./OnlineScreen";

vi.mock("next/navigation", () => ({ useRouter: () => router }));

const ROOM = { code: "ABCD", kind: "online", status: "lobby", board: "training", map: "island", seats: [] };

describe("OnlineScreen", () => {
  beforeEach(async () => {
    await logIn(ANA);
    server.on("GET /me/room", null).on("GET /rooms", []);
  });

  it("says who is playing and that there is no room yet", async () => {
    await logIn(GUEST);
    show(<OnlineScreen />);
    expect(screen.getByRole("link", { name: "Perfil de Visita (convidado)" }).getAttribute("href")).toBe("/perfil");
    expect(await screen.findByText(/Nenhuma sala aberta/)).toBeDefined();
    expect(screen.queryByLabelText("Sua sala")).toBeNull();
  });

  it("creates a room with the setup remembered from the menu", async () => {
    preferences.players.set("archer,morwen");
    server.on("POST /rooms", ROOM);
    const { user } = show(<OnlineScreen />);
    await user.click(screen.getByRole("switch", { name: /Sala privada/ }));
    expect(screen.getByRole("switch", { name: /Sala pública/ })).toBeDefined();
    await user.click(screen.getByRole("button", { name: "Criar sala" }));
    expect(server.sentTo("POST /rooms")).toEqual([
      {
        board: preferences.board.fallback,
        map: preferences.map.fallback,
        character: "archer",
        look: null,
        is_public: true,
      },
    ]);
    expect(router.push).toHaveBeenCalledWith("/sala?codigo=ABCD");
  });

  it("never asks for a character still locked", async () => {
    preferences.players.set("seraphiel");
    server.on("GET /progress", { level: 1 }).on("POST /rooms", ROOM);
    preferences.level.set(1);
    const { user } = show(<OnlineScreen />);
    await user.click(screen.getByRole("button", { name: "Criar sala" }));
    expect(server.sentTo("POST /rooms")).toMatchObject([{ character: "morwen" }]);
  });

  it("stays put and says why when the room can't be created", async () => {
    server.on("POST /rooms", new Refusal("ENGINE_UNAVAILABLE", 503));
    const { user } = show(<OnlineScreen />);
    await user.click(screen.getByRole("button", { name: "Criar sala" }));
    expect((await screen.findByRole("alert")).textContent).toContain("servidor das regras");
    expect(router.push).not.toHaveBeenCalled();
  });

  it("goes to a room by its code, however it's typed", async () => {
    const { user } = show(<OnlineScreen />);
    const enter = screen.getByRole<HTMLButtonElement>("button", { name: "Entrar" });
    expect(enter.disabled).toBe(true);
    await user.type(screen.getByPlaceholderText("ABCD"), "ab-cd");
    await user.click(enter);
    expect(router.push).toHaveBeenCalledWith("/sala?codigo=ABCD");
  });

  it("lists the public rooms", async () => {
    const listing = { ...ROOM, host_name: "Bia", characters: ["morwen", "monk"], max_players: 8 };
    server.on("GET /rooms", [listing]);
    show(<OnlineScreen />);
    const link = await screen.findByRole("link", { name: /Sala de Bia/ });
    expect(link.getAttribute("href")).toBe("/sala?codigo=ABCD");
    expect(within(link).getByText("2/8")).toBeDefined();
  });

  it("asks twice before abandoning a match", async () => {
    server.on("GET /me/room", { ...ROOM, status: "playing" }).on("POST /rooms/ABCD/leave", undefined);
    const { user } = show(<OnlineScreen />);
    await user.click(await screen.findByRole("button", { name: "Abandonar" }));
    expect(server.sentTo("POST /rooms/ABCD/leave")).toHaveLength(0);
    server.on("GET /me/room", null);
    await user.click(screen.getByRole("button", { name: "Abandonar mesmo" }));
    expect(server.sentTo("POST /rooms/ABCD/leave")).toHaveLength(1);
    await vi.waitFor(() => expect(screen.queryByLabelText("Sua sala")).toBeNull());
  });

  it("leaves a lobby at once", async () => {
    server.on("GET /me/room", ROOM).on("POST /rooms/ABCD/leave", undefined);
    const { user } = show(<OnlineScreen />);
    await user.click(await screen.findByRole("button", { name: "Sair" }));
    expect(server.sentTo("POST /rooms/ABCD/leave")).toHaveLength(1);
  });
});
