import type { CardChoice } from "@/game/domain/cards/choice";
import type { GameClient, GameUpdate } from "@/game/application/gameClient";
import type { CardId } from "@/game/domain/cards/catalog";
import type { GameErrorCode } from "@/game/domain/core/errors";
import type { Clause } from "@/game/domain/characters/scribe/types";
import type { GameCommand } from "@/game/domain/core/commands";
import type { PlayerId } from "@/game/domain/core/ids";
import type { Board, TimedBlessing } from "@/game/domain/types";
import { DEFAULT_TIMINGS, type PlaybackTimings } from "@/features/shared/config";
import { canActivateAbility, canPlayCard, canRoll, createInitialView, type MatchView } from "./matchView";
import { updateSteps, type PlaybackStep } from "./playback";
import { tallyStats } from "@/game/domain/stats/matchStats";

const ERROR_MESSAGES: Record<GameErrorCode, string> = {
  NOT_YOUR_TURN: "Não é a sua vez.",
  GAME_FINISHED: "A partida já terminou.",
  UNKNOWN_PLAYER: "Jogador desconhecido.",
  DISCARD_PENDING: "Escolha uma carta para descartar primeiro.",
  NO_DISCARD_PENDING: "Não há carta para descartar.",
  UNKNOWN_CARD: "Essa carta não está na sua mão.",
  CARD_ALREADY_PLAYED: "Você já usou as cartas deste turno.",
  NOT_ENOUGH_ENERGY: "Energia insuficiente para essa carta.",
  ALREADY_SHIELDED: "O Escudo Arcano já está ativo.",
  DICE_BOOST_ACTIVE: "Já há uma carta de dado esperando a próxima rolagem.",
  INVALID_TARGET: "Escolha um oponente como alvo.",
  INVALID_VALUE: "Escolha um valor de 1 a 6.",
  NO_PORTAL_AHEAD: "Não há portal à frente.",
  NO_HELL: "Não há inferno neste tabuleiro.",
  WARD_PENDING: "Decida primeiro se usa a habilidade contra a armadilha.",
  NO_WARD_PENDING: "Não há armadilha esperando resposta.",
  NO_ABILITY: "Este personagem não tem habilidade.",
  ABILITY_REACTIVE: "Esta habilidade dispara sozinha, na hora certa.",
  ABILITY_NOT_READY: "A habilidade ainda está carregando.",
  ENERGY_FULL: "Sua energia já está no máximo.",
  ABILITY_ALREADY_READY: "Sua habilidade já está pronta.",
  EMPTY_DISCARD: "Nenhuma carta foi jogada ainda.",
  HAND_FULL: "Sua mão está cheia.",
  NO_CARDS_LEFT: "Não há mais cartas no seu baralho nem no descarte.",
  TOO_MANY_CARDS: "Escolha menos cartas.",
  INVALID_SEALS: "Escolha 4 casas diferentes dentro do alcance.",
  SILENCED: "Você está silenciado: não pode jogar cartas.",
  INVALID_FLAMES: "Escolha até 3 casas diferentes do caminho.",
  INVALID_FROST: "Escolha até 2 casas diferentes que ainda não congelaram.",
  CANNOT_FUSE: "Você precisa de 3 cartas iguais que se fundem.",
  GRACE_PENDING: "Escolha primeiro a sua dádiva do céu.",
  NO_GRACE_PENDING: "Não há dádiva do céu para escolher.",
  INVALID_GRACE: "Essa dádiva não está à escolha aqui.",
  VOID_FULL: "O Vazio já está cheio: solte algo antes.",
  INVALID_VOID: "O Vazio não pode fazer isso nessa casa.",
  VOID_EMPTY: "O Vazio está vazio.",
  NO_HARM_AHEAD: "Nenhuma armadilha à vista à frente.",
  NOT_YOUR_CARD: "Essa carta é de outro personagem.",
  NO_SACRIFICE: "Você precisa de outra carta na mão para queimar.",
  INVALID_SACRIFICE: "Escolha a carta que vai ser queimada.",
  NO_INNER_FLAME: "Você não tem nenhuma Chama Interna para liberar.",
  NO_FIRE: "Não há fogo no tabuleiro nem oponente queimando.",
  NO_BLACK_FIRE: "Não há fogo negro no tabuleiro.",
  NO_SNOW_AHEAD: "Nenhuma neve ou gelo seu nas próximas 10 casas.",
  NO_SNOWBOUND: "Nenhum oponente preso na neve ou no gelo.",
  INVALID_ELEMENT: "Escolha um elemento.",
  ELEMENT_LOCKED: "Não dá para dobrar o mesmo elemento duas vezes seguidas.",
  RAID_PENDING: "Esperando a Alquimista escolher as cartas do cemitério.",
  NO_RAID_PENDING: "Não há cemitério aberto para escolher.",
  NO_HARM_TILE_AHEAD: "Não há nenhuma casa ruim à sua frente.",
  NO_GIFT_TILE_AHEAD: "Não há nenhuma casa boa à frente desse oponente.",
  NOT_ON_HARM_TILE: "Você precisa estar numa casa ruim para trocar.",
  TARGET_ON_HARM_TILE: "Esse oponente também está numa casa ruim.",
  GRAVEYARDS_EMPTY: "Os cemitérios estão vazios.",
  BLACKED_OUT: "Apagão do PEM: sem cartas e sem habilidade.",
  NO_CORRUPTED: "Não há Carta Corrompida para apagar.",
  NO_OVERLOADED_OPPONENT: "Nenhum oponente está com mais de 5 cartas.",
  IN_THE_VOID: "Dentro do Vazio nenhuma carta funciona.",
  INVALID_WALL: "A muralha só sobe numa casa livre perto de alguém.",
  NO_TARGET_AHEAD: "Não há oponente à frente para prender.",
  NO_CREATION: "Você precisa de uma muralha, laço ou brisa em jogo.",
  STOLEN_SLOTS_FULL: "Você já guarda o máximo de habilidades roubadas: use uma antes.",
  NO_STOLEN_ABILITY: "Você não guarda nenhuma habilidade roubada.",
  STOLEN_ALREADY_USED: "Você já usou uma habilidade roubada neste turno.",
  CLONE_ALREADY_UP: "Seu Clone Oco já está em campo.",
  NOT_SUBMERGED: "O Reino Submerso ainda não emergiu.",
  ALREADY_FLOODED: "Você já alagou uma casa neste turno.",
  INVALID_FLOOD: "Essa casa não pode ser alagada.",
  NO_WATER_AHEAD: "Você precisa estar numa casa alagada, com outra à frente.",
  INK_NOT_FULL: "A tinta ainda não encheu: a profecia precisa de 4 gotas.",
  INVALID_CLAUSES: "Escolha as cláusulas da profecia, sem repetir.",
  NOT_A_SCROLL: "Essa carta não é um pergaminho selado.",
  SEALED_SCROLL: "Pergaminho selado: não dá para jogar nem descartar, só rasgar.",
  NO_ECHO: "O Eco Celestial ainda não despertou.",
  INVALID_ECHO: "Escolha uma bênção ativa ou uma carta do Céu da sua mão.",
  NO_HEAVEN_AHEAD: "Não há casa do Céu à frente.",
};

export interface MatchStoreOptions {
  /** A spectator's snapshot has no seat either, so null alone can't tell it from hot-seat. */
  spectator?: boolean;
}

/** Sends commands to the GameClient and replays the resulting events step by step (see model/README.md). */
export class MatchStore {
  /** Null until the first snapshot arrives. */
  board: Board | null = null;
  /** Seats the computer plays (see model/bots.ts): the screen never speaks for them. */
  computerSeats: readonly PlayerId[] = [];
  private view: MatchView | null = null;
  private seat: PlayerId | null = null;
  private seq = -1;
  /** Bumped on close, so a connect that resolves after it is dropped (React StrictMode mounts twice). */
  private session = 0;
  private unsubscribe: (() => void) | null = null;
  private queue: PlaybackStep[] = [];
  private timer: ReturnType<typeof setTimeout> | null = null;
  private readonly listeners = new Set<() => void>();
  /** Only watches (the party TV): sends no commands and shows no controls (see viewerControls). */
  readonly spectator: boolean;

  constructor(
    private readonly client: GameClient,
    private readonly timings: PlaybackTimings = DEFAULT_TIMINGS,
    { spectator = false }: MatchStoreOptions = {},
  ) {
    this.spectator = spectator;
  }

  /** Joins the match; resolves once the snapshot is on screen. */
  open = async (): Promise<void> => {
    const session = ++this.session;
    const early: GameUpdate[] = [];
    let joined = false;
    // Subscribed before connecting, so an update racing the snapshot isn't lost (enqueue drops what it covers).
    this.unsubscribe?.();
    this.unsubscribe = this.client.subscribe((update) => (joined ? this.enqueue(update) : early.push(update)));
    const snapshot = await this.client.connect();
    if (session !== this.session) return;
    this.stopPlayback();
    this.board = snapshot.state.board;
    this.seat = snapshot.localPlayerId;
    this.seq = snapshot.seq;
    joined = true;
    this.setView(createInitialView(snapshot.state));
    early.forEach(this.enqueue);
  };

  close = (): void => {
    this.session += 1;
    this.unsubscribe?.();
    this.unsubscribe = null;
    this.client.close();
    this.stopPlayback();
  };

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  /** Null while connecting. */
  getSnapshot = (): MatchView | null => this.view;

  /** The seat the snapshot pinned this screen to; null in hot-seat (feed it to viewerControls). */
  get pinnedSeat(): PlayerId | null {
    return this.seat;
  }

  /** Who this screen plays as now: the pinned seat online, whoever's turn it is in hot-seat, no one for a spectator. */
  get localPlayerId(): PlayerId | null {
    if (this.spectator) return null;
    return this.seat ?? this.view?.activePlayerId ?? null;
  }

  rollDice = (): void => {
    if (!this.view || !canRoll(this.view)) return;
    this.dispatch({ type: "rollDice", playerId: this.view.activePlayerId });
  };

  /** The hourglass ran out; the screen keeps the clock since it pauses for animations (see model/README.md). */
  forfeitTurn = (): void => {
    if (!this.view || !canRoll(this.view)) return;
    this.dispatch({ type: "forfeitTurn", playerId: this.view.activePlayerId });
  };

  playCard = (cardUid: string, choice: CardChoice = {}): void => {
    if (!this.view || !canPlayCard(this.view)) return;
    this.dispatch({
      type: "playCard",
      playerId: this.view.activePlayerId,
      cardUid,
      ...choice,
    });
  };

  fuseCards = (cardId: CardId): void => {
    if (!this.view || !canRoll(this.view)) return;
    this.dispatch({
      type: "fuseCards",
      playerId: this.view.activePlayerId,
      cardId,
    });
  };

  sacrificeEnergy = (): void => {
    if (!this.view || !canRoll(this.view)) return;
    this.dispatch({ type: "sacrificeEnergy", playerId: this.view.activePlayerId });
  };

  purgeCorrupted = (cardUid: string): void => {
    if (!this.view || !canRoll(this.view)) return;
    this.dispatch({ type: "purgeCorrupted", playerId: this.view.activePlayerId, cardUid });
  };

  discardCard = (cardUid: string): void => {
    const pending = this.view?.pendingDiscard;
    if (!pending || this.view?.isAnimating) return;
    this.dispatch({ type: "discardCard", playerId: pending.playerId, cardUid });
  };

  /** The choice is the activateAbility command's payload (see ui/abilities). */
  activateAbility = (
    choice: Omit<Extract<GameCommand, { type: "activateAbility" }>, "type" | "playerId"> = {},
  ): void => {
    if (!this.view || !canActivateAbility(this.view)) return;
    this.dispatch({ type: "activateAbility", playerId: this.view.activePlayerId, ...choice });
  };

  /** The Shadow Warden fires the stolen ability in `slot` (both alike when `fuse`) with its own choice. */
  useStolenAbility = (
    slot: number,
    fuse: boolean,
    choice: Omit<Extract<GameCommand, { type: "activateAbility" }>, "type" | "playerId"> = {},
  ): void => {
    if (!this.view || !canRoll(this.view)) return;
    this.dispatch({ type: "useStolenAbility", playerId: this.view.activePlayerId, slot, fuse, ...choice });
  };

  /** Tears up a Sealed Scroll from the active player's hand. */
  breakScroll = (cardUid: string): void => {
    if (!this.view || !canRoll(this.view)) return;
    this.dispatch({ type: "breakScroll", playerId: this.view.activePlayerId, cardUid });
  };

  /** The Scribe's Blood Prophecy, from full ink. */
  writeProphecy = (targetId: string, clauses: readonly Clause[]): void => {
    if (!this.view || !canRoll(this.view)) return;
    this.dispatch({ type: "writeProphecy", playerId: this.view.activePlayerId, targetId, clauses });
  };

  /** Seraphiel's Celestial Echo: a heaven card copied or a blessing doubled. */
  echoBlessing = (pick: { cardUid?: string; blessing?: TimedBlessing }): void => {
    if (!this.view || !canRoll(this.view)) return;
    this.dispatch({ type: "echoBlessing", playerId: this.view.activePlayerId, ...pick });
  };

  /** Auric in the Sunken Kingdom floods `tile` at will. */
  floodTile = (tile: number): void => {
    if (!this.view || !canRoll(this.view)) return;
    this.dispatch({ type: "floodTile", playerId: this.view.activePlayerId, tile });
  };

  /** Sets down the Void's `index`th item: after `tile` for a harm (a new rift), on it for a spell. */
  placeVoid = (index: number, tile: number, doubled = false): void => {
    if (!this.view || !canRoll(this.view)) return;
    this.dispatch({ type: "placeVoid", playerId: this.view.activePlayerId, index, tile, doubled });
  };

  raidGraveyard = (cardUids: readonly string[]): void => {
    const pending = this.view?.pendingRaid;
    if (!pending) return;
    this.dispatch({ type: "raidGraveyard", playerId: pending.owner, cardUids });
  };

  chooseGrace = (pick: { blessing?: TimedBlessing; cardId?: CardId }): void => {
    const pending = this.view?.pendingGrace;
    if (!pending || this.view?.isAnimating) return;
    this.dispatch({ type: "chooseGrace", playerId: pending.playerId, ...pick });
  };

  answerWard = (use: boolean): void => {
    const pending = this.view?.pendingWard;
    if (!pending || this.view?.isAnimating) return;
    this.dispatch({ type: "answerWard", playerId: pending.playerId, use });
  };

  /** Only a request: whoever is authoritative decides if the match restarts. */
  restart = (): void => {
    if (!this.view || this.view.isAnimating) return;
    this.dispatch({ type: "restart" });
  };

  /** The one exit for commands: a pinned seat only ever speaks for itself. */
  private dispatch(command: GameCommand): void {
    const view = this.view;
    if (!view || this.spectator) return;
    if ("playerId" in command && this.seat !== null && command.playerId !== this.seat) return;
    this.setView({ ...view, isAnimating: true, error: null });
    this.client.send(command).then(
      (result) => {
        if (!result.ok) this.showError(ERROR_MESSAGES[result.code]);
      },
      () => this.showError("Falha ao enviar a jogada."),
    );
  }

  private showError(message: string): void {
    if (!this.view) return;
    this.setView({ ...this.view, isAnimating: false, error: { id: (this.view.error?.id ?? 0) + 1, message } });
  }

  private enqueue = ({ seq, state, events }: GameUpdate): void => {
    // A repeat or an update the snapshot already covers; a gap is fine, the last step syncs to the full state.
    if (seq <= this.seq) return;
    this.seq = seq;
    this.queue.push(...updateSteps(events, state, this.timings), {
      apply: (view) => ({ ...view, stats: tallyStats(view.stats, events) }),
      durationMs: 0,
    });
    if (this.timer === null) this.runNextStep();
  };

  private runNextStep = (): void => {
    if (!this.view) return;
    const step = this.queue.shift();
    if (!step) {
      this.timer = null;
      this.setView({ ...this.view, isAnimating: false });
      return;
    }
    this.setView(step.apply({ ...this.view, isAnimating: true }));
    this.timer = setTimeout(this.runNextStep, step.durationMs);
  };

  private stopPlayback(): void {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
    this.queue = [];
  }

  private setView(view: MatchView): void {
    this.view = view;
    this.listeners.forEach((listener) => listener());
  }
}
