// @vitest-environment jsdom
import { ANA, GUEST, logIn, Refusal, server, show } from "@/testing/screen";
import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import type { Friends } from "./api";
import { FriendsPanel } from "./FriendsPanel";
import { InviteFriends } from "./InviteFriends";
import { UsernameForm } from "./UsernameForm";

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
    const { user } = show(<InviteFriends code="ABCD" seated={["ana", "caio", null]} />);
    await user.click(await screen.findByRole("button", { name: /Chamar Bia/ }));
    expect(server.sentTo("POST /rooms/ABCD/invites")).toEqual([{ friend_id: "bia" }]);
    expect(await screen.findByRole("button", { name: /Convite enviado a Bia/ })).toBeDefined();
    expect(screen.queryByRole("button", { name: /Caio|Duda/ })).toBeNull();
  });

  it("saves the @ without the sign, in small letters", async () => {
    server.on("PUT /me/username", { ...ANA, username: "rainha" });
    const { user } = show(<UsernameForm user={{ ...ANA, username: null }} />);
    await user.type(screen.getByRole("textbox"), "@Rainha");
    await user.click(screen.getByRole("button", { name: "Salvar @" }));
    expect(server.sentTo("PUT /me/username")).toEqual([{ username: "rainha" }]);
  });
});
