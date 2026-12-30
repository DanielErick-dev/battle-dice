// @vitest-environment jsdom
import { ANA, logIn, router, server, show } from "@/testing/screen";
import { screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ConnectionStatus } from "@/features/match/model/roomConnection";
import { OnlineMatch } from "./OnlineMatch";

// What the room says, set by each test; the socket, the sound and the 3D board stay out.
const room = vi.hoisted(() => ({
  status: { kind: "live" } as unknown,
  view: null as unknown,
  presence: { seats: [] as unknown[] },
  retryNow: vi.fn(),
  restart: vi.fn(),
  giveUp: vi.fn(),
}));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/features/shared/party/joinRoom", () => ({
  joinRoom: () => ({ subscribePresence: () => () => {}, presence: room.presence }),
}));
vi.mock("@/features/match/hooks/useRoomConnection", () => ({ useRoomConnection: () => room.status }));
vi.mock("@/features/match/model/roomConnection", () => ({
  RoomConnection: class {
    retryNow = room.retryNow;
    store = {
      subscribe: () => () => {},
      getSnapshot: () => room.view,
      board: {},
      pinnedSeat: "p1:morwen",
      pinnedSeats: ["p1:morwen"],
      restart: room.restart,
      giveUp: room.giveUp,
    };
  },
}));
vi.mock("@/features/match/hooks/useGameAudio", () => ({ useGameAudio: () => ({ sounds: {} }) }));
vi.mock("@/features/match/hooks/useMatchAudio", () => ({ useMatchAudio: () => {} }));
vi.mock("@/features/match/ui/screen/usePreloadedRoster", () => ({ usePreloadedRoster: () => {} }));
vi.mock("@/features/match/ui/hud/LoadingCurtain", () => ({ LoadingCurtain: () => <p>Carregando</p> }));
vi.mock("@/features/match/ui/screen/MatchTable", () => ({
  MatchTable: ({
    children,
    onRestart,
    onLeave,
    giveUp,
  }: {
    children: ReactNode;
    onRestart: (() => void) | null;
    onLeave: () => void;
    giveUp: { run: () => void } | null;
  }) => (
    <main>
      {giveUp && <button onClick={giveUp.run}>Desistir</button>}
      {onRestart && <button onClick={onRestart}>De novo</button>}
      <button onClick={onLeave}>Sair da sala</button>
      {children}
    </main>
  ),
}));

const PLAYERS = [
  { id: "p1:morwen", name: "Ana" },
  { id: "p2:monk", name: "Bia" },
];

function play(status: ConnectionStatus, { over = false, host = true, dropped = false, third = false } = {}) {
  room.status = status;
  room.view = { players: PLAYERS, winnerId: over ? "p1:morwen" : null, isAnimating: false };
  room.presence.seats = PLAYERS.map(({ id, name }) => ({
    playerId: id,
    playerName: name,
    controllerName: dropped ? null : name,
  }));
  if (third) room.presence.seats.push({ playerId: "p3:fairy", playerName: "Caio", controllerName: "Caio" });
  server.on("GET /rooms/ABCD", { board: "training", map: "island", hourglass: true, is_host: host });
  const onEnd = vi.fn();
  return { onEnd, ...show(<OnlineMatch code="ABCD" onEnd={onEnd} />) };
}

describe("OnlineMatch", () => {
  beforeEach(() => logIn(ANA));

  it("waits behind the curtain until the room is known", async () => {
    play({ kind: "live" });
    expect(screen.getByText("Carregando")).toBeDefined();
    expect(await screen.findByRole("main")).toBeDefined();
  });

  it("names the others who dropped, never yourself", async () => {
    play({ kind: "live" }, { dropped: true });
    expect((await screen.findByRole("status")).textContent).toContain("Bia está fora");
  });

  it("keeps the board under a notice while it reconnects", async () => {
    const { user } = play({ kind: "reconnecting", attempt: 1 });
    await user.click(await screen.findByRole("button", { name: "Tentar agora" }));
    expect(room.retryNow).toHaveBeenCalledOnce();
  });

  it("after the match the host deals again or takes everyone back to the lobby", async () => {
    server.on("POST /rooms/ABCD/lobby", {});
    const { user } = play({ kind: "live" }, { over: true });
    await user.click(await screen.findByRole("button", { name: "De novo" }));
    expect(room.restart).toHaveBeenCalledOnce();
    await user.click(screen.getByRole("button", { name: /Voltar à sala/ }));
    expect(server.sentTo("POST /rooms/ABCD/lobby")).toHaveLength(1);
  });

  it("after the match the others wait for the host", async () => {
    play({ kind: "live" }, { over: true, host: false });
    expect(await screen.findByText(/O anfitrião decide/)).toBeDefined();
    expect(screen.queryByRole("button", { name: "De novo" })).toBeNull();
  });

  it("lets anyone out of the room after the match, not only the host", async () => {
    router.push.mockClear();
    server.on("POST /rooms/ABCD/leave", undefined);
    const { user } = play({ kind: "live" }, { over: true, host: false });
    await user.click(await screen.findByRole("button", { name: "Sair da sala" }));
    await vi.waitFor(() => expect(router.push).toHaveBeenCalledWith("/online"));
  });

  it("goes straight back when the room ended the match for everyone", () => {
    const { onEnd } = play({ kind: "closed", reason: "HOST_CLOSED" });
    expect(onEnd).toHaveBeenCalledOnce();
  });

  it("explains first when only this screen is out", async () => {
    const { onEnd, user } = play({ kind: "closed", reason: "SEAT_RELEASED" });
    expect(screen.getByRole("alert").textContent).toContain("outra aba");
    expect(onEnd).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Continuar aqui" }));
    expect(onEnd).toHaveBeenCalledOnce();
  });

  it("offers another try when nobody answered", () => {
    play({ kind: "failed", reason: null });
    expect(screen.getByRole("alert").textContent).toContain("Não deu para conectar");
    expect(screen.getByRole("button", { name: "Tentar de novo" })).toBeDefined();
  });

  it("ends the match for both when one of two gives up", async () => {
    const { user } = play({ kind: "live" });
    await user.click(await screen.findByRole("button", { name: "Desistir" }));
    expect(room.giveUp).toHaveBeenCalledWith("p1:morwen");
    expect(router.push).not.toHaveBeenCalled();
  });

  it("leaves the seat to a bot when others play on", async () => {
    room.giveUp.mockClear();
    const { user } = play({ kind: "live" }, { third: true });
    server.on("POST /rooms/ABCD/leave", undefined);
    await user.click(await screen.findByRole("button", { name: "Desistir" }));
    await vi.waitFor(() => expect(router.push).toHaveBeenCalledWith("/online"));
    expect(room.giveUp).not.toHaveBeenCalled();
  });
});
