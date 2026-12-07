import type { GameCommand } from "../domain/core/commands";
import { applyCommand, type GameTransition } from "../domain/core/engine";
import { GameRuleError } from "../domain/core/errors";
import type { PlayerId } from "../domain/core/ids";
import { projectEvents, projectState } from "../domain/core/projection";
import type { GameState } from "../domain/types";
import type { CommandResult, GameClient, GameUpdate, GameUpdateListener, Snapshot } from "./gameClient";
import type { MatchRecording } from "./replayGameClient";

type Resolve = (state: GameState, command: GameCommand) => GameTransition;

/** Runs the rules in the browser: one hot-seat match, everyone at this screen. */
export class LocalGameClient implements GameClient {
  private readonly listeners = new Set<GameUpdateListener>();
  private seq = 0;
  private readonly opening: GameState;
  /** Every accepted command, in order: with the opening state they replay the whole match. */
  private readonly played: GameCommand[] = [];

  /**
   * `resolve` is swapped only by tests that need loaded dice. A `localPlayerId` pins this screen to one seat
   * and sends only what that seat may see, as a server would; null (hot-seat) sends the full state.
   */
  constructor(
    private state: GameState,
    private readonly resolve: Resolve = applyCommand,
    private readonly localPlayerId: PlayerId | null = null,
  ) {
    this.opening = state;
  }

  /** Picks a recorded match up where it stopped: the commands are played again on its opening state. */
  static resume(recording: MatchRecording, resolve: Resolve = applyCommand, localPlayerId: PlayerId | null = null) {
    const client = new LocalGameClient(recording.opening, resolve, localPlayerId);
    for (const command of recording.commands) {
      client.state = resolve(client.state, command).state;
      client.played.push(command);
    }
    client.seq = recording.commands.length;
    return client;
  }

  /** The authoritative state right now (computer players read it to pick their move). */
  get current(): GameState {
    return this.state;
  }

  /** The opening state and the accepted commands so far (see ReplayGameClient). */
  get recording(): MatchRecording {
    return { opening: this.opening, commands: [...this.played] };
  }

  async connect(): Promise<Snapshot> {
    return { seq: this.seq, state: this.visible(this.state), localPlayerId: this.localPlayerId };
  }

  async send(command: GameCommand): Promise<CommandResult> {
    let transition: GameTransition;
    try {
      transition = this.resolve(this.state, command);
    } catch (error) {
      if (error instanceof GameRuleError) return { ok: false, code: error.code };
      throw error;
    }
    this.state = transition.state;
    this.played.push(command);
    this.seq += 1;
    const update: GameUpdate = {
      seq: this.seq,
      state: this.visible(transition.state),
      events:
        this.localPlayerId === null
          ? transition.events
          : projectEvents(transition.events, this.localPlayerId, transition.state),
    };
    this.listeners.forEach((listener) => listener(update));
    return { ok: true };
  }

  subscribe(listener: GameUpdateListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  close(): void {
    this.listeners.clear();
  }

  private visible(state: GameState): GameState {
    return this.localPlayerId === null ? state : projectState(state, this.localPlayerId);
  }
}
