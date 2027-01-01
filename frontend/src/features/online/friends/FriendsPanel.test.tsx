// @vitest-environment jsdom
import { ANA, GUEST, logIn, Refusal, router, server, show } from "@/testing/screen";
import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { RoomSeat } from "../api";
import type { Friends } from "./api";
import { FriendNotices } from "./FriendNotices";
import { FriendsPanel } from "./FriendsPanel";
import { InviteFriends } from "./InviteFriends";
import { UsernameForm } from "./UsernameForm";

let screenPath = "/";
vi.mock("next/navigation", () => ({ useRouter: () => router, usePathname: () => screenPath }));

const seat = (id: string, change: Partial<RoomSeat> = {}): RoomSeat => ({
  id: `seat-${id}`,
  user_id: id,
  has_account: true,
  name: id,
  character: "morwen",
  look: null,
  is_bot: false,
  is_host: false,
  is_me: false,
  is_mine: false,
  companion_of: null,
  ready: false,
  team: null,
  emote: null,
  emote_at: null,
  ...change,
});

const BIA = { id: "bia", name: "Bia", username: "bia" };
const list = (change: Partial<Friends> = {}): Friends => ({
  friends: [],
  received: [],
  sent: [],
  invites: [],
  ...change,
});

describe("friends", () => {
  beforeEach(() => logIn(ANA));

  it("asks for a friend by their @ and clears the box only when it went", async () => {
    server.on("GET /me/friends", list()).on("POST /me/friends", new Refusal("UNKNOWN_USERNAME", 404));
    const { user } = show(<FriendsPanel user={ANA} />);
    const box = screen.getByRole<HTMLInputElement>("textbox", { name: "@ do amigo" });
    await user.type(box, "@bia");
    await user.click(screen.getByRole("button", { name: "Adicionar" }));
    expect((await screen.findByRole("alert")).textContent).toContain("Ninguém usa esse @");
    expect(box.value).toBe("@bia");
    server.on("POST /me/friends", undefined).on("GET /me/friends", list({ sent: [BIA] }));
    await user.click(screen.getByRole("button", { name: "Adicionar" }));
    expect(await screen.findByText("ainda não respondeu")).toBeDefined();
    expect(box.value).toBe("");
  });

  it("answers a request", async () => {
    server.on("GET /me/friends", list({ received: [BIA] })).on("POST /me/friends/bia/accept", undefined);
    const { user } = show(<FriendsPanel user={ANA} />);
    const accept = await screen.findByRole("button", { name: "Aceitar" });
    server.on("GET /me/friends", list({ friends: [{ ...BIA, presence: "playing" }] }));
    await user.click(accept);
    expect(await screen.findByText("jogando")).toBeDefined();
  });

  it("opens a friend's profile, and only unfriends on the second click", async () => {
    server
      .on("GET /me/friends", list({ friends: [{ ...BIA, presence: "online" }] }))
      .on("GET /me/friends/bia", {
        ...BIA,
        since: "2026-12-01T12:00:00Z",
        stats: { played: 4, won: 1, characters: [{ character: "morwen", played: 4, won: 1 }] },
      })
      .on("DELETE /me/friends/bia", undefined);
    const { user } = show(<FriendsPanel user={ANA} />);
    await user.click(await screen.findByRole("button", { name: "Perfil" }));
    expect(await screen.findByText(/1 vitória em 4 partidas · joga mais de Morwen/)).toBeDefined();
    await user.click(screen.getByRole("button", { name: /Desfazer amizade/ }));
    expect(server.sentTo("DELETE /me/friends/bia")).toEqual([]);
    await user.click(screen.getByRole("button", { name: "Desfazer mesmo?" }));
    expect(server.sentTo("DELETE /me/friends/bia")).toHaveLength(1);
  });

  it("shows a call to a room with the way in", async () => {
    server.on("GET /me/friends", list({ invites: [{ code: "ABCD", from_name: "Bia" }] }));
    show(<FriendsPanel user={ANA} />);
    const call = within(await screen.findByRole("status"));
    expect(call.getByRole("link", { name: "Entrar" }).getAttribute("href")).toBe("/sala?codigo=ABCD");
  });

  it("sends a guest to make an account", () => {
    show(<FriendsPanel user={GUEST} />);
    expect(screen.getByRole("link").getAttribute("href")).toBe("/perfil");
    expect(server.asked.filter(({ request }) => request === "GET /me/friends")).toEqual([]);
  });

  it("calls only friends who are around and not in the room yet", async () => {
    server
      .on(
        "GET /me/friends",
        list({
          friends: [
            { ...BIA, presence: "online" },
            { id: "caio", name: "Caio", username: "caio", presence: "online" },
            { id: "duda", name: "Duda", username: "duda", presence: "offline" },
          ],
        }),
      )
      .on("POST /rooms/ABCD/invites", undefined);
    const { user } = show(
      <InviteFriends code="ABCD" seats={[seat("ana", { is_me: true }), seat("caio")]} full={false} />,
    );
    await user.click(await screen.findByRole("button", { name: /Chamar Bia/ }));
    expect(server.sentTo("POST /rooms/ABCD/invites")).toEqual([{ friend_id: "bia" }]);
    expect(await screen.findByRole("button", { name: /Convite enviado a Bia/ })).toBeDefined();
    expect(screen.queryByRole("button", { name: /Caio|Duda/ })).toBeNull();
  });

  it("adds whoever is at the table and isn't a friend yet, guests aside", async () => {
    server
      .on("GET /me/friends", list({ friends: [{ ...BIA, presence: "online" }] }))
      .on("POST /rooms/ABCD/friends", undefined);
    const seats = [seat("ana", { is_me: true }), seat("bia"), seat("Caio"), seat("Visita", { has_account: false })];
    const { user } = show(<InviteFriends code="ABCD" seats={seats} full />);
    const table = within(await screen.findByRole("group", { name: "Adicionar aos amigos" }));
    expect(table.getAllByRole("button")).toHaveLength(1);
    await user.click(table.getByRole("button", { name: "Adicionar Caio" }));
    expect(server.sentTo("POST /rooms/ABCD/friends")).toEqual([{ friend_id: "Caio" }]);
  });

  it("calls a friend from the list to the room this player already waits in", async () => {
    server
      .on("GET /me/friends", list({ friends: [{ ...BIA, presence: "online" }] }))
      .on("GET /me/room", { code: "WXYZ", status: "lobby" })
      .on("POST /rooms/WXYZ/invites", undefined);
    const { user } = show(<FriendsPanel user={ANA} />);
    await user.click(await screen.findByRole("button", { name: "Jogar" }));
    await vi.waitFor(() => expect(router.push).toHaveBeenCalledWith("/sala?codigo=WXYZ"));
    expect(server.sentTo("POST /rooms/WXYZ/invites")).toEqual([{ friend_id: "bia" }]);
  });

  it("opens a room for them when there is none", async () => {
    server
      .on("GET /me/friends", list({ friends: [{ ...BIA, presence: "online" }] }))
      .on("GET /me/room", null)
      .on("POST /rooms", { code: "NEWW" })
      .on("POST /rooms/NEWW/invites", undefined);
    const { user } = show(<FriendsPanel user={ANA} />);
    await user.click(await screen.findByRole("button", { name: "Jogar" }));
    await vi.waitFor(() => expect(router.push).toHaveBeenCalledWith("/sala?codigo=NEWW"));
  });

  it("shows calls and requests over the menu, never over a match", async () => {
    const waiting = list({
      invites: [{ code: "ABCD", from_name: "Bia" }],
      received: [{ ...BIA, id: "caio", name: "Caio" }],
    });
    server.on("GET /me/friends", waiting);
    screenPath = "/";
    const { user, unmount } = show(<FriendNotices />);
    expect((await screen.findByRole("link", { name: "Entrar" })).getAttribute("href")).toBe("/sala?codigo=ABCD");
    await user.click(screen.getByRole("button", { name: "Depois" }));
    expect(screen.queryByText("Caio quer ser seu amigo")).toBeNull();
    unmount();
    server.asked.length = 0;
    screenPath = "/partida";
    show(<FriendNotices />);
    expect(screen.queryByRole("status")).toBeNull();
    expect(server.asked).toEqual([]);
  });

  it("saves the @ without the sign, in small letters", async () => {
    server.on("PUT /me/username", { ...ANA, username: "rainha" });
    const { user } = show(<UsernameForm user={{ ...ANA, username: null }} />);
    await user.type(screen.getByRole("textbox"), "@Rainha");
    await user.click(screen.getByRole("button", { name: "Salvar @" }));
    expect(server.sentTo("PUT /me/username")).toEqual([{ username: "rainha" }]);
  });
});
