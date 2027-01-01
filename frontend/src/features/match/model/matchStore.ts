import type { OmenAnswer } from "@/game/domain/characters/morwen/types";
import type { GameEvent } from "@/game/domain/core/events";
import { CARD_GAMBLE_ENERGY } from "@/game/domain/characters/jester/cardGamble";
import type { CardChoice } from "@/game/domain/cards/choice";
import type { GameClient, GameUpdate } from "@/game/application/gameClient";
import type { Emote } from "@/game/application/party";
import type { CardId } from "@/game/domain/cards/catalog";
import type { AbilityId } from "@/game/domain/abilities/ability";
import type { GameErrorCode } from "@/game/domain/core/errors";
import type { Clause } from "@/game/domain/characters/scribe/types";
import type { GameCommand } from "@/game/domain/core/commands";
import type { PlayerId } from "@/game/domain/core/ids";
import type { Board, TimedBlessing } from "@/game/domain/types";
import { DEFAULT_TIMINGS, type PlaybackTimings } from "@/features/shared/config";
import { canActivateAbility, canPlayCard, canRoll, createInitialView, withFx, type MatchView } from "./matchView";
import { updateSteps, type PlaybackStep } from "./playback";
import { tallyStats } from "@/game/domain/stats/matchStats";

export const ERROR_MESSAGES: Record<GameErrorCode, string> = {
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
  NO_STAKE: `Você precisa de 1 carta e ${CARD_GAMBLE_ENERGY} de energia para apostar.`,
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
  CARD_ALREADY_GIVEN: "Você já passou uma carta nesta vez.",
  ALLY_HAND_FULL: "A mão do seu aliado está cheia.",
  NO_SACRIFICE: "Faltam cartas na mão para jogar esta.",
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
  LUCK_ALREADY_RIGGED: "Você já tem uma Carta Marcada esperando o dado da sorte.",
  INVALID_COLOUR: "Escolha vermelho ou preto.",
  NO_ONE_HERE: "Nenhum oponente no mesmo lugar que você.",
  BLUFF_PENDING: "Esperando a carta que o blefe cobrou.",
  NO_BLUFF_PENDING: "Nenhum blefe para pagar.",
  NO_CHARMED: "Nenhum encantado sem proteção para dançar.",
  NOT_ENOUGH_CHARMED: "A valsa precisa de dois encantados.",
  NO_CHARMED_ENERGY: "Nenhum encantado sem proteção tem energia para emprestar.",
  LOVE_SHIELD_UP: "O Escudo de Amor já está armado.",
  INVALID_DANCE: "Passos do baile inválidos.",
  NO_DRAG_TARGET: "Ninguém ao alcance para arrastar ao inferno.",
  NO_CORRUPTED: "Não há Carta Corrompida para apagar.",
  NO_OVERLOADED_OPPONENT: "Nenhum oponente está com mais de 5 cartas.",
  IN_THE_VOID: "Dentro do Vazio nenhuma carta funciona.",
  INVALID_WALL: "A muralha só sobe numa casa livre perto de alguém.",
  NO_TARGET_AHEAD: "Não há oponente à frente para prender.",
  NO_SOULS: "Não há almas no mapa, e fora do caminho principal ninguém se ergue.",
  NO_DEAD: "Você não tem nenhum esqueleto no mapa.",
  NOT_ENOUGH_DEAD: "O Colosso precisa de 3 esqueletos seus no mapa.",
  NO_BODY_NEAR: "Nenhum esqueleto seu a até 20 casas.",
  INVALID_BODY: "Escolha um esqueleto seu ao alcance.",
  NO_TARGET_NEAR: "Nenhum oponente a até 10 casas de você.",
  NO_TRAP_TO_PULL_TO: "Nenhum oponente desprotegido com uma armadilha por perto.",
  COLOSSUS_ALREADY_UP: "Você já está no ombro do Colosso.",
  NIGHT_ALREADY_FALLEN: "A Noite dos Mortos já caiu.",
  NO_ALLY: "Nenhum aliado seu pode receber isso agora.",
  STILL_IN_HELL: "Esta carta só funciona depois de sair do Inferno.",
  NO_HELL_WOUNDS: "O Inferno ainda não tirou nada de você para cobrar.",
  NO_STAR_TARGET: "Nenhum oponente à frente ao alcance da estrela.",
  EXTRA_TURN_WON: "Você já vai jogar de novo: outra vez extra não soma.",
  NO_HEAVEN_CARDS: "Ninguém tem carta do Céu na mão.",
  NO_CREATION: "Você precisa de uma muralha, laço ou brisa em jogo.",
  STOLEN_SLOTS_FULL: "Você já guarda o máximo de habilidades roubadas: use uma antes.",
  NO_STOLEN_ABILITY: "Você não guarda nenhuma habilidade roubada.",
  STOLEN_ALREADY_USED: "Você já usou uma habilidade roubada neste turno.",
  CLONE_ALREADY_UP: "Seu Clone Oco já está em campo.",
  NOT_SUBMERGED: "O Reino Submerso ainda não emergiu.",
  ALREADY_FLOODED: "O alagamento ainda está recarregando.",
  INVALID_FLOOD: "Essa casa não pode ser alagada.",
  NO_WATER_AHEAD: "Você precisa estar numa casa alagada, com outra à frente.",
  INK_NOT_FULL: "A tinta ainda não encheu: a profecia precisa de 4 gotas.",
  INVALID_CLAUSES: "Escolha as cláusulas da profecia, sem repetir.",
  NOT_A_SCROLL: "Essa carta não é um pergaminho selado.",
  SEALED_SCROLL: "Pergaminho selado: não dá para jogar nem descartar, só rasgar.",
  NO_ECHO: "O Eco Celestial ainda não despertou.",
  INVALID_ECHO: "Escolha uma bênção ativa ou uma carta do Céu da sua mão.",
  NO_HEAVEN_AHEAD: "Não há casa do Céu à frente.",
  OMEN_PENDING: "Falta responder à magia da Morwen.",
  NO_OMEN_PENDING: "Não há nada da Morwen para responder.",
  NO_PREY: "Nenhum rival no caminho para caçar.",
  BEASTS_STAY_OUT: "As feras não entram no céu nem no inferno.",
  INVALID_BEAST: "Essa fera não pode ser escolhida agora.",
  INVALID_LILY: "O sapo não pode ficar nessa casa.",
  INVALID_FORM: "Essa forma não é possível agora.",
  FROGS_FULL: "Já há 2 sapos no mapa.",
  NO_BEAST: "Nenhuma fera sua pode agir agora.",
  NO_WOLF: "Precisa de um lobo no mapa.",
  TWIN_ALREADY_OUT: "O segundo lobo já está no mapa.",
  NOT_HUNGRY: "Esse lobo não está atrás de comida agora.",
  REFUSES_FOOD: "Sob a Lua Carmesim, as feras recusam comida.",
  CAUGHT_IN_WEB: "As feras da Morwen não deixam você entrar nesse portal.",
};

/** How fast playback runs (see setPace); the scene's clock follows playbackRate so 3D and timers stay together. */
export interface PlaybackPace {
  /** Every animation runs this many times faster (the HUD's 2×). */
  speed: number;
  /** An ability whose animation is fast-forwarded, already seen by this player. */
  skips: (ability: AbilityId) => boolean;
  /** Told as an ability's animation starts playing at its own pace. */
  onWatched: (ability: AbilityId) => void;
}

const NORMAL_PACE: PlaybackPace = { speed: 1, skips: () => false, onWatched: () => {} };

/** A skipped animation still plays, this many times faster, so every effect reaches its end state. */
export const SKIP_RATE = 6;

interface QueuedStep {
  step: PlaybackStep;
  /** Which update it belongs to: a skip fast-forwards that whole update. */
  update: number;
  /** The ability the update plays out, if any. */
  ability: AbilityId | null;
}

export interface MatchStoreOptions {
  /** A spectator's snapshot has no seat either, so null alone can't tell it from hot-seat. */
  spectator?: boolean;
  /** Updates wait in the queue until `release()`, while the 3D board loads behind the curtain. */
  held?: boolean;
}

/** Sends commands to the GameClient and replays the resulting events step by step (see model/README.md). */
export class MatchStore {
  /** Null until the first snapshot arrives. */
  board: Board | null = null;
  /** Seats the computer plays (see model/bots.ts): the screen never speaks for them. */
  computerSeats: readonly PlayerId[] = [];
  private view: MatchView | null = null;
  private seats: readonly PlayerId[] = [];
  private seq = -1;
  /** Bumped on close, so a connect that resolves after it is dropped (React StrictMode mounts twice). */
  private session = 0;
  private unsubscribe: (() => void) | null = null;
  private queue: QueuedStep[] = [];
  private timer: ReturnType<typeof setTimeout> | null = null;
  private pace: PlaybackPace = NORMAL_PACE;
  private updates = 0;
  private skipped = new Set<number>();
  /** The step on screen now: its update, and when its wait ends (real ms), to reschedule it on a skip. */
  private current: { queued: QueuedStep; endsAt: number; rate: number } | null = null;
  private readonly listeners = new Set<() => void>();
  /** Only watches (the party TV): sends no commands and shows no controls (see viewerControls). */
  readonly spectator: boolean;
  private held: boolean;

  constructor(
    private readonly client: GameClient,
    private readonly timings: PlaybackTimings = DEFAULT_TIMINGS,
    { spectator = false, held = false }: MatchStoreOptions = {},
  ) {
    this.spectator = spectator;
    this.held = held;
  }

  /** Speed-up and skipping, as the player set them; a change applies from the next step. */
  setPace = (pace: PlaybackPace): void => {
    this.pace = pace;
  };

  /** The chosen playback speed (the HUD's 2×), also while idle: the computer players think faster with it. */
  get paceSpeed(): number {
    return this.pace.speed;
  }

  /** How many times faster than normal the step on screen plays (1 while idle). */
  get playbackRate(): number {
    return this.current ? this.current.rate : 1;
  }

  /** An ability's animation is playing at its own pace and may be skipped. */
  get canSkip(): boolean {
    const queued = this.current?.queued;
    return !!queued && queued.ability !== null && !this.skipped.has(queued.update);
  }

  /** Fast-forwards the rest of the ability animation on screen. */
  skipAnimation = (): void => {
    const current = this.current;
    if (!current || !this.canSkip || this.timer === null || !this.view) return;
    this.skipped.add(current.queued.update);
    const rate = this.rateOf(current.queued);
    const left = Math.max(0, current.endsAt - Date.now()) * (current.rate / rate);
    clearTimeout(this.timer);
    this.current = { ...current, endsAt: Date.now() + left, rate };
    this.timer = setTimeout(this.runNextStep, left);
    this.setView({ ...this.view });
  };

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
    const { localPlayerId, localPlayerIds } = snapshot;
    this.seats = localPlayerIds ?? (localPlayerId === null ? [] : [localPlayerId]);
    this.seq = snapshot.seq;
    joined = true;
    this.setView(createInitialView(snapshot.state));
    early.forEach(this.enqueue);
  };

  /** The board is on screen: whatever happened meanwhile plays out now. */
  release = (): void => {
    this.held = false;
    if (this.timer === null && this.queue.length > 0) this.runNextStep();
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

  /** The seats the snapshot pinned this screen to; none in hot-seat (feed them to viewerControls). */
  get pinnedSeats(): readonly PlayerId[] {
    return this.seats;
  }

  /** The first of them: the one that belongs to this screen's account. */
  get pinnedSeat(): PlayerId | null {
    return this.seats[0] ?? null;
  }

  /** Who this screen plays as now: its seat online (whichever is up, when friends share it), whoever's turn it is in hot-seat, no one for a spectator. */
  get localPlayerId(): PlayerId | null {
    if (this.spectator) return null;
    const active = this.view?.activePlayerId ?? null;
    if (active !== null && this.seats.includes(active)) return active;
    return this.pinnedSeat ?? active;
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

  /** Resigns for `playerId`, whoever's turn it is; the board plays out what it still had first. */
  giveUp = (playerId: PlayerId): void => {
    if (!this.view || this.view.winnerId !== null) return;
    this.dispatch({ type: "giveUp", playerId });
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

  giveCard = (cardUid: string, targetId: PlayerId): void => {
    if (!this.view || !canRoll(this.view)) return;
    this.dispatch({ type: "giveCard", playerId: this.view.activePlayerId, targetId, cardUid });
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

  payBluff = (cardUid: string): void => {
    const pending = this.view?.pendingBluff;
    if (!pending || this.view?.isAnimating) return;
    this.dispatch({ type: "payBluff", playerId: pending.playerId, cardUid });
  };

  chooseGrace = (pick: { blessing?: TimedBlessing; cardId?: CardId }): void => {
    const pending = this.view?.pendingGrace;
    if (!pending || this.view?.isAnimating) return;
    this.dispatch({ type: "chooseGrace", playerId: pending.playerId, ...pick });
  };

  /** Morwen's doll, a frog's toll, the frog that leaves or the die picked. */
  answerOmen = (answer: OmenAnswer): void => {
    const pending = this.view?.pendingOmen;
    if (!pending || this.view?.isAnimating) return;
    this.dispatch({ type: "answerOmen", playerId: pending.playerId, ...answer });
  };

  /** Buys off the round of the wolf after the active player. */
  feedBeast = (beastId: string): void => {
    if (!this.view || !canRoll(this.view)) return;
    this.dispatch({ type: "feedBeast", playerId: this.view.activePlayerId, beastId });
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

  /** The one exit for commands: a pinned screen only ever speaks for its own seats. */
  private dispatch(command: GameCommand): void {
    const view = this.view;
    if (!view || this.spectator) return;
    if ("playerId" in command && this.seats.length > 0 && !this.seats.includes(command.playerId)) return;
    this.setView({ ...view, isAnimating: true, error: null });
    this.client.send(command).then(
      (result) => {
        if (!result.ok) this.showError(ERROR_MESSAGES[result.code]);
      },
      () => this.showError("Falha ao enviar a jogada."),
    );
  }

  /** A player's figure makes a gesture, over whatever is playing out: nothing in the match waits for it. */
  showEmote = (playerId: PlayerId, emote: Emote): void => {
    if (!this.view) return;
    const { emotes } = this.view.fx;
    const id = (emotes[playerId]?.id ?? 0) + 1;
    this.setView(withFx(this.view, { emotes: { ...emotes, [playerId]: { id, emote } } }));
  };

  private showError(message: string): void {
    if (!this.view) return;
    this.setView({ ...this.view, isAnimating: false, error: { id: (this.view.error?.id ?? 0) + 1, message } });
  }

  /** A computer's ability coming ready is no news for the table: playing it would only be a silent wait. */
  private announced = (event: GameEvent): boolean =>
    event.type !== "abilityReady" || !this.computerSeats.includes(event.playerId);

  private enqueue = ({ seq, state, events }: GameUpdate): void => {
    // A repeat or an update the snapshot already covers; a gap is fine, the last step syncs to the full state.
    if (seq <= this.seq) return;
    this.seq = seq;
    const update = ++this.updates;
    const ability = events.find((event) => event.type === "abilityUsed")?.ability ?? null;
    if (ability !== null) {
      if (this.pace.skips(ability)) this.skipped.add(update);
      else this.pace.onWatched(ability);
    }
    const steps = [
      ...updateSteps(events.filter(this.announced), state, this.timings),
      { apply: (view: MatchView) => ({ ...view, stats: tallyStats(view.stats, events) }), durationMs: 0 },
    ];
    this.queue.push(...steps.map((step) => ({ step, update, ability })));
    if (this.held) {
      // Busy rather than idle, so nobody acts on a table that has already moved on.
      if (this.view && !this.view.isAnimating) this.setView({ ...this.view, isAnimating: true });
    } else if (this.timer === null) this.runNextStep();
  };

  private rateOf({ update }: QueuedStep): number {
    return this.skipped.has(update) ? Math.max(SKIP_RATE, this.pace.speed) : this.pace.speed;
  }

  private runNextStep = (): void => {
    if (!this.view) return;
    const queued = this.queue.shift();
    if (!queued) {
      this.timer = null;
      this.current = null;
      this.skipped.clear();
      this.setView({ ...this.view, isAnimating: false });
      return;
    }
    const rate = this.rateOf(queued);
    const wait = queued.step.durationMs / rate;
    this.current = { queued, endsAt: Date.now() + wait, rate };
    this.setView(queued.step.apply({ ...this.view, isAnimating: true }));
    this.timer = setTimeout(this.runNextStep, wait);
  };

  private stopPlayback(): void {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
    this.current = null;
    this.queue = [];
    this.skipped.clear();
  }

  private setView(view: MatchView): void {
    this.view = view;
    this.listeners.forEach((listener) => listener());
  }
}
