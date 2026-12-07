import { describe, expect, it } from "vitest";
import { CLASSIC_BOARD } from "../domain/board/presets";
import { createGame } from "../domain/core/engine";
import { loadedDice, withPlayer } from "../domain/testing";
import type { GameUpdate } from "./gameClient";
import { LocalGameClient } from "./localGameClient";

const PLAYERS = [
  { id: "p1", name: "Aria" },
  { id: "p2", name: "Bran" },
];

const local = () => new LocalGameClient(createGame(CLASSIC_BOARD, PLAYERS, { seed: 1 }), loadedDice([3, 2]));

describe("LocalGameClient", () => {
  it("connects at once as a hot-seat, at seq 0", async () => {
    const snapshot = await local().connect();

    expect(snapshot.seq).toBe(0);
    expect(snapshot.localPlayerId).toBeNull();
    expect(snapshot.state.players.map(({ id }) => id)).toEqual(["p1", "p2"]);
  });

  it("numbers each accepted command one after the other", async () => {
    const client = local();
    const updates: GameUpdate[] = [];
    client.subscribe((update) => updates.push(update));

    await client.send({ type: "rollDice", playerId: "p1" });
    await client.send({ type: "rollDice", playerId: "p2" });

    expect(updates.map(({ seq }) => seq)).toEqual([1, 2]);
    expect(updates[0]?.events.length).toBeGreaterThan(0);
    expect((await client.connect()).seq).toBe(2);
  });

  it("answers a rule refusal with its plain code, without an update", async () => {
    const client = local();
    const updates: GameUpdate[] = [];
    client.subscribe((update) => updates.push(update));

    const result = await client.send({ type: "rollDice", playerId: "p2" });

    expect(result).toEqual({ ok: false, code: "NOT_YOUR_TURN" });
    expect(JSON.parse(JSON.stringify(result))).toEqual(result);
    expect(updates).toEqual([]);
    expect((await client.connect()).seq).toBe(0);
  });

  it("reconnects onto the latest state, as a resync after a drop would", async () => {
    const client = local();
    const updates: GameUpdate[] = [];
    client.subscribe((update) => updates.push(update));

    await client.send({ type: "rollDice", playerId: "p1" });
    const snapshot = await client.connect();

    expect(snapshot.seq).toBe(updates[0]?.seq);
    expect(snapshot.state).toBe(updates[0]?.state);
    expect(snapshot.state.currentPlayerIndex).toBe(1);
  });

  it("stops notifying a listener once it unsubscribes", async () => {
    const client = local();
    const updates: GameUpdate[] = [];
    const unsubscribe = client.subscribe((update) => updates.push(update));

    unsubscribe();
    const result = await client.send({ type: "rollDice", playerId: "p1" });

    expect(result).toEqual({ ok: true });
    expect(updates).toEqual([]);
  });

  it("sends a pinned seat only what it may see, as a server would", async () => {
    const full = withPlayer(createGame(CLASSIC_BOARD, PLAYERS, { seed: 1 }), "p1", { energy: 5 });
    const client = new LocalGameClient(full, loadedDice([3, 2]), "p2");
    const updates: GameUpdate[] = [];
    client.subscribe((update) => updates.push(update));

    const snapshot = await client.connect();
    await client.send({ type: "sacrificeEnergy", playerId: "p1" });
    await client.send({ type: "rollDice", playerId: "p1" });

    expect(snapshot.localPlayerId).toBe("p2");
    expect(snapshot.state.players[1]?.hand).toEqual(full.players[1]?.hand);
    const aria = full.players[0];
    const secrets = [...(aria?.hand ?? []), ...(aria?.deck ?? [])].map(({ uid }) => uid);
    expect(updates[0]?.events.map(({ type }) => type)).toContain("cardDrawn");
    for (const message of [snapshot, ...updates]) {
      const serialized = JSON.stringify(message);
      for (const uid of secrets) expect(serialized).not.toContain(uid);
      expect(message.state.rng).toEqual({ seed: 0, counter: 0 });
    }
  });

  it("keeps the full state in hot-seat", async () => {
    const full = createGame(CLASSIC_BOARD, PLAYERS, { seed: 1 });
    expect((await new LocalGameClient(full).connect()).state).toBe(full);
  });

  it("stops notifying after close", async () => {
    const client = local();
    const updates: GameUpdate[] = [];
    client.subscribe((update) => updates.push(update));

    client.close();
    await client.send({ type: "rollDice", playerId: "p1" });

    expect(updates).toEqual([]);
  });
});

describe("resuming a recorded match", () => {
  it("lands on the same state, keeps the history and takes new commands", async () => {
    const opening = createGame(
      { size: 40, effects: {} },
      [
        { id: "a", name: "A", ability: null },
        { id: "b", name: "B", ability: null },
      ],
      { seed: 11 },
    );
    const live = new LocalGameClient(opening);
    await live.send({ type: "rollDice", playerId: "a" });
    await live.send({ type: "rollDice", playerId: "b" });

    const resumed = LocalGameClient.resume(live.recording);
    expect(resumed.current).toEqual(live.current);
    expect(resumed.recording.commands).toHaveLength(2);
    expect(await resumed.send({ type: "rollDice", playerId: "a" })).toEqual({ ok: true });
    expect((await resumed.connect()).seq).toBe(3);
  });
});
