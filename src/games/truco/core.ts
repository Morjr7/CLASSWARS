// Motor do truco 1×1 (paulista e mineiro são a MESMA máquina com configurações diferentes).
// Regras: docs/arquitetura-partidas.md §3.5–3.7. Puro: sem React, sem Math.random, sem Date.now.
// Roda no navegador (mesa, bot) e no servidor (juiz).
import { createRng } from "../rng";
import { IllegalMoveError, type GameEngine, type GameResult, type Seat } from "../types";
import {
  DECK,
  cardStrength,
  manilhaRankFromVira,
  type Card,
  type ManilhaRule,
  type Rank,
} from "./cards";

export interface TrucoConfig {
  id: "truco-paulista" | "truco-mineiro";
  manilhas: ManilhaRule;
  /** Escada de valores da mão: [normal, truco, seis, nove, doze]. */
  ladder: readonly number[];
  /** Pontos que disparam a mão de onze (paulista: 11) / mão de dez (mineiro: 10). */
  lastHandAt: number;
  /** Quanto vale a mão de onze/dez quando o jogador decide jogar. */
  lastHandStake: number;
  /** A partir de qual rodada (1 = primeira) pode jogar carta encoberta; null = nunca. */
  coveredFrom: number | null;
  /** Pontos para vencer a partida. */
  target: number;
  /** Tempos esgotados tolerados: nos primeiros o motor joga sozinho; no último o jogador perde. */
  maxTimeouts: number;
}

/** "last" = mão de onze/dez · "iron" = mão de ferro (os dois na última mão, jogam no escuro). */
export type HandSpecial = "last" | "iron" | null;

export interface Play {
  card: Card;
  covered: boolean;
}
export interface Round {
  leader: Seat;
  plays: [Play | null, Play | null];
  winner: Seat | "tie" | null;
}

/** decide = jogador da mão de onze/dez escolhe se joga · play = alguém joga carta (ou pede truco) · respond = alguém responde a um pedido. */
export type Phase = "decide" | "play" | "respond" | "over";

export type HandEndReason = "rounds" | "run" | "last-run" | "all-tied";

export interface HandEnd {
  handNo: number;
  winner: Seat | null;
  points: number;
  reason: HandEndReason;
  /** Quem correu (motivo run / last-run). */
  ranBy: Seat | null;
  rounds: Round[];
  vira: Card | null;
  stake: number;
}

export interface TrucoState {
  v: 1;
  id: TrucoConfig["id"];
  /** Semente secreta da partida (fica só no servidor). */
  seed: string;
  handNo: number;
  score: [number, number];
  /** Quem é "mão" (começa a 1ª rodada) nesta mão. Alterna a cada mão. */
  handStarter: Seat;
  /** 3 posições fixas por jogador; null = carta já jogada. */
  hands: [(Card | null)[], (Card | null)[]];
  vira: Card | null;
  rounds: Round[];
  phase: Phase;
  /** Quem joga a próxima carta. */
  toPlay: Seat;
  /** Índice na escada (0 = mão normal, 1 = truco, 2 = seis, 3 = nove, 4 = doze). */
  level: number;
  /** Quem fez o último pedido aceito: só o outro pode aumentar depois. */
  lastRaiser: Seat | null;
  /** Pedido aguardando resposta. */
  pending: { by: Seat; level: number } | null;
  special: HandSpecial;
  /** Quem decide a mão de onze/dez. */
  decider: Seat | null;
  /** Quanto vale a mão agora. */
  stake: number;
  timeouts: [number, number];
  lastHand: HandEnd | null;
  result: GameResult | null;
}

export type TrucoMove =
  | { t: "play"; slot: number; covered: boolean }
  /** Pedir truco / seis / nove / doze (na vez de jogar) ou aumentar (ao responder). */
  | { t: "raise" }
  /** Aceitar o pedido, ou aceitar jogar a mão de onze/dez. */
  | { t: "accept" }
  /** Correr do pedido, ou correr da mão de onze/dez. */
  | { t: "run" };

export interface ViewPlay {
  /** null = carta encoberta do adversário (o valor nunca é revelado). */
  card: Card | null;
  covered: boolean;
}
export interface ViewRound {
  leader: Seat;
  plays: [ViewPlay | null, ViewPlay | null];
  winner: Seat | "tie" | null;
}
export interface ViewHandEnd extends Omit<HandEnd, "rounds"> {
  rounds: ViewRound[];
}

export interface TrucoView {
  id: TrucoConfig["id"];
  seat: Seat;
  score: [number, number];
  target: number;
  handNo: number;
  handStarter: Seat;
  /** Minhas 3 posições: carta, "hidden" (mão de ferro: não posso ver) ou null (já joguei). */
  hand: (Card | "hidden" | null)[];
  /** Quantas cartas o adversário ainda tem na mão. */
  oppCards: number;
  vira: Card | null;
  manilhaRank: Rank | null;
  /** Manilhas fixas (mineiro), da mais forte para a mais fraca. */
  fixedManilhas: Card[] | null;
  rounds: ViewRound[];
  phase: Phase;
  turn: Seat | null;
  toPlay: Seat;
  stake: number;
  level: number;
  ladder: number[];
  /** Valor que um pedido (truco/aumentar) pediria agora; null se não dá mais. */
  nextStake: number | null;
  lastRaiser: Seat | null;
  pending: { by: Seat; level: number; value: number } | null;
  special: HandSpecial;
  decider: Seat | null;
  lastHandAt: number;
  /** Quanto vale a mão de onze/dez se o jogador decidir jogar. */
  lastHandStake: number;
  coveredFrom: number | null;
  /** Jogadas permitidas para ESTE jogador agora. */
  legal: TrucoMove[];
  lastHand: ViewHandEnd | null;
  timeouts: [number, number];
  maxTimeouts: number;
  result: GameResult | null;
}

const other = (s: Seat): Seat => (s === 0 ? 1 : 0);

function cloneState(s: TrucoState): TrucoState {
  return {
    ...s,
    score: [s.score[0], s.score[1]],
    hands: [s.hands[0].slice(), s.hands[1].slice()],
    rounds: s.rounds.map((r) => ({ ...r, plays: [r.plays[0], r.plays[1]] })),
    pending: s.pending ? { ...s.pending } : null,
    timeouts: [s.timeouts[0], s.timeouts[1]],
  };
}

/** Quem leva a mão a partir das rodadas já resolvidas (regras de empate do documento). undefined = ainda não decidida. */
export function handWinnerFromRounds(results: (Seat | "tie")[]): Seat | null | undefined {
  const [r1, r2, r3] = results;
  if (r1 === undefined || r2 === undefined) return undefined;
  if (r3 === undefined) {
    if (r1 !== "tie" && r1 === r2) return r1;
    if (r1 !== "tie" && r2 === "tie") return r1; // empatou a 2ª: leva quem ganhou a 1ª
    if (r1 === "tie" && r2 !== "tie") return r2; // empatou a 1ª: leva quem ganhar a 2ª
    return undefined; // 1×1 ou empate-empate: vai para a 3ª
  }
  if (r3 !== "tie") return r3;
  if (r1 !== "tie") return r1; // empatou a 3ª: leva quem ganhou a 1ª
  return null; // empate nas três: ninguém pontua
}

export function createTrucoEngine(
  config: TrucoConfig,
): GameEngine<TrucoState, TrucoMove, TrucoView> {
  const maxLevel = config.ladder.length - 1;
  const base = config.ladder[0] ?? 1;
  const stakeAt = (lvl: number) => config.ladder[lvl] ?? base;

  function strength(p: Play, vira: Card | null) {
    return p.covered ? -1 : cardStrength(p.card, config.manilhas, vira);
  }

  function deal(s: TrucoState, handNo: number, starter: Seat) {
    const rng = createRng(`${s.seed}|mao|${handNo}`);
    const deck = rng.shuffle(DECK);
    const a = [deck[0], deck[2], deck[4]] as Card[];
    const b = [deck[1], deck[3], deck[5]] as Card[];
    s.hands = starter === 0 ? [a, b] : [b, a];
    s.vira = config.manilhas.kind === "vira" ? (deck[6] as Card) : null;
    s.handNo = handNo;
    s.handStarter = starter;
    s.rounds = [{ leader: starter, plays: [null, null], winner: null }];
    s.toPlay = starter;
    s.level = 0;
    s.lastRaiser = null;
    s.pending = null;
    s.stake = base;
    const at0 = s.score[0] >= config.lastHandAt;
    const at1 = s.score[1] >= config.lastHandAt;
    if (at0 && at1) {
      s.special = "iron";
      s.decider = null;
      s.phase = "play";
    } else if (at0 || at1) {
      s.special = "last";
      s.decider = at0 ? 0 : 1;
      s.phase = "decide";
    } else {
      s.special = null;
      s.decider = null;
      s.phase = "play";
    }
  }

  function endHand(
    s: TrucoState,
    winner: Seat | null,
    points: number,
    reason: HandEndReason,
    ranBy: Seat | null,
  ) {
    s.lastHand = {
      handNo: s.handNo,
      winner,
      points: winner === null ? 0 : points,
      reason,
      ranBy,
      rounds: s.rounds.map((r) => ({ ...r, plays: [r.plays[0], r.plays[1]] })),
      vira: s.vira,
      stake: s.stake,
    };
    if (winner !== null) s.score[winner] = Math.min(config.target, s.score[winner] + points);
    if (winner !== null && s.score[winner] >= config.target) {
      s.phase = "over";
      s.pending = null;
      s.result = { winner, reason: "points", score: [s.score[0], s.score[1]] };
      return;
    }
    deal(s, s.handNo + 1, other(s.handStarter));
  }

  function canRaise(s: TrucoState, seat: Seat) {
    return s.special === null && s.pending === null && s.level < maxLevel && s.lastRaiser !== seat;
  }

  function turn(s: TrucoState): Seat | null {
    switch (s.phase) {
      case "over":
        return null;
      case "decide":
        return s.decider;
      case "respond":
        return s.pending ? other(s.pending.by) : null;
      case "play":
        return s.toPlay;
    }
  }

  function legalMoves(s: TrucoState, seat: Seat): TrucoMove[] {
    if (s.result || turn(s) !== seat) return [];
    if (s.phase === "decide") return [{ t: "accept" }, { t: "run" }];
    if (s.phase === "respond") {
      const out: TrucoMove[] = [{ t: "accept" }, { t: "run" }];
      if (s.pending && s.pending.level < maxLevel) out.push({ t: "raise" });
      return out;
    }
    const out: TrucoMove[] = [];
    const roundNo = s.rounds.length;
    const coverOk =
      config.coveredFrom !== null && roundNo >= config.coveredFrom && s.special !== "iron";
    s.hands[seat].forEach((c, slot) => {
      if (!c) return;
      out.push({ t: "play", slot, covered: false });
      if (coverOk) out.push({ t: "play", slot, covered: true });
    });
    if (canRaise(s, seat)) out.push({ t: "raise" });
    return out;
  }

  function sameMove(a: TrucoMove, b: TrucoMove) {
    if (a.t !== b.t) return false;
    if (a.t === "play" && b.t === "play") return a.slot === b.slot && a.covered === b.covered;
    return true;
  }

  function applyMove(state: TrucoState, seat: Seat, move: TrucoMove): TrucoState {
    if (state.result) throw new IllegalMoveError("game-over");
    if (turn(state) !== seat) throw new IllegalMoveError("not-your-turn");
    if (!legalMoves(state, seat).some((m) => sameMove(m, move)))
      throw new IllegalMoveError("illegal-move");
    const s = cloneState(state);

    if (s.phase === "decide") {
      if (move.t === "accept") {
        s.stake = config.lastHandStake;
        s.phase = "play";
      } else {
        endHand(s, other(seat), base, "last-run", seat);
      }
      return s;
    }

    if (s.phase === "respond") {
      const p = s.pending as { by: Seat; level: number };
      if (move.t === "accept") {
        s.level = p.level;
        s.stake = stakeAt(p.level);
        s.lastRaiser = p.by;
        s.pending = null;
        s.phase = "play";
      } else if (move.t === "run") {
        endHand(s, p.by, stakeAt(p.level - 1), "run", seat);
      } else {
        // aumentar: aceita o pedido anterior e pede o próximo
        s.pending = { by: seat, level: p.level + 1 };
      }
      return s;
    }

    // fase play
    if (move.t === "raise") {
      s.pending = { by: seat, level: s.level + 1 };
      s.phase = "respond";
      return s;
    }
    if (move.t !== "play") throw new IllegalMoveError("illegal-move");
    const card = s.hands[seat][move.slot] as Card;
    s.hands[seat][move.slot] = null;
    const round = s.rounds[s.rounds.length - 1] as Round;
    round.plays[seat] = { card, covered: move.covered };
    const opp = round.plays[other(seat)];
    if (!opp) {
      s.toPlay = other(seat);
      return s;
    }
    const mine = round.plays[seat] as Play;
    const a = strength(mine, s.vira);
    const b = strength(opp, s.vira);
    round.winner = a === b ? "tie" : a > b ? seat : other(seat);
    const decided = handWinnerFromRounds(s.rounds.map((r) => r.winner as Seat | "tie"));
    if (decided !== undefined) {
      endHand(s, decided, s.stake, decided === null ? "all-tied" : "rounds", null);
      return s;
    }
    // empate: quem abriu a rodada empatada abre a próxima
    const leader = round.winner === "tie" ? round.leader : round.winner;
    s.rounds.push({ leader, plays: [null, null], winner: null });
    s.toPlay = leader;
    return s;
  }

  function init(seed: string): TrucoState {
    const s: TrucoState = {
      v: 1,
      id: config.id,
      seed,
      handNo: 0,
      score: [0, 0],
      handStarter: 0,
      hands: [[], []],
      vira: null,
      rounds: [],
      phase: "play",
      toPlay: 0,
      level: 0,
      lastRaiser: null,
      pending: null,
      special: null,
      decider: null,
      stake: base,
      timeouts: [0, 0],
      lastHand: null,
      result: null,
    };
    const starter: Seat = createRng(`${seed}|inicio`).int(2) === 0 ? 0 : 1;
    deal(s, 1, starter);
    return s;
  }

  function forfeit(
    state: TrucoState,
    seat: Seat,
    reason: "timeout" | "resign" | "disconnect",
  ): TrucoState {
    if (state.result) return state;
    const lose = (why: string) => {
      const s = cloneState(state);
      s.phase = "over";
      s.pending = null;
      s.result = { winner: other(seat), reason: why, score: [s.score[0], s.score[1]] };
      return s;
    };
    if (reason !== "timeout") return lose(reason);
    if (turn(state) !== seat) return state;
    const count = state.timeouts[seat] + 1;
    if (count >= config.maxTimeouts) {
      const s = lose("timeout");
      s.timeouts[seat] = count;
      return s;
    }
    // Tempo esgotado antes do limite: o motor age pelo jogador (corre do pedido / joga a primeira carta).
    let next: TrucoState;
    if (state.phase === "play") {
      const slot = state.hands[seat].findIndex((c) => c !== null);
      next = applyMove(state, seat, { t: "play", slot, covered: false });
    } else {
      next = applyMove(state, seat, { t: "run" });
    }
    const s = next === state ? cloneState(state) : next;
    s.timeouts = [state.timeouts[0], state.timeouts[1]];
    s.timeouts[seat] = count;
    return s;
  }

  function maskRound(r: Round, seat: Seat): ViewRound {
    const mask = (p: Play | null, owner: Seat): ViewPlay | null =>
      p ? { card: p.covered && owner !== seat ? null : p.card, covered: p.covered } : null;
    return {
      leader: r.leader,
      plays: [mask(r.plays[0], 0), mask(r.plays[1], 1)],
      winner: r.winner,
    };
  }

  function view(s: TrucoState, seat: Seat): TrucoView {
    const blind = s.special === "iron";
    const nextLevel = s.pending ? s.pending.level + 1 : s.level + 1;
    return {
      id: s.id,
      seat,
      score: [s.score[0], s.score[1]],
      target: config.target,
      handNo: s.handNo,
      handStarter: s.handStarter,
      hand: s.hands[seat].map((c) => (c === null ? null : blind ? "hidden" : c)),
      oppCards: s.hands[other(seat)].filter((c) => c !== null).length,
      vira: s.vira,
      manilhaRank: s.vira ? manilhaRankFromVira(s.vira) : null,
      fixedManilhas: config.manilhas.kind === "fixed" ? config.manilhas.cards.slice() : null,
      rounds: s.rounds.map((r) => maskRound(r, seat)),
      phase: s.phase,
      turn: turn(s),
      toPlay: s.toPlay,
      stake: s.stake,
      level: s.level,
      ladder: config.ladder.slice(),
      nextStake: s.special === null && nextLevel <= maxLevel ? stakeAt(nextLevel) : null,
      lastRaiser: s.lastRaiser,
      pending: s.pending
        ? { by: s.pending.by, level: s.pending.level, value: stakeAt(s.pending.level) }
        : null,
      special: s.special,
      decider: s.decider,
      lastHandAt: config.lastHandAt,
      lastHandStake: config.lastHandStake,
      coveredFrom: config.coveredFrom,
      legal: legalMoves(s, seat),
      lastHand: s.lastHand
        ? { ...s.lastHand, rounds: s.lastHand.rounds.map((r) => maskRound(r, seat)) }
        : null,
      timeouts: [s.timeouts[0], s.timeouts[1]],
      maxTimeouts: config.maxTimeouts,
      result: s.result
        ? {
            ...s.result,
            ...(s.result.score
              ? { score: [s.result.score[0], s.result.score[1]] as [number, number] }
              : {}),
          }
        : null,
    };
  }

  function parseMove(raw: unknown): TrucoMove {
    if (!raw || typeof raw !== "object" || Array.isArray(raw))
      throw new IllegalMoveError("bad-move");
    const r = raw as Record<string, unknown>;
    const t = r["t"];
    if (t === "raise" || t === "accept" || t === "run") {
      if (Object.keys(r).length !== 1) throw new IllegalMoveError("bad-move");
      return { t };
    }
    if (t === "play") {
      const slot = r["slot"];
      const covered = r["covered"] ?? false;
      if (typeof slot !== "number" || !Number.isInteger(slot) || slot < 0 || slot > 2)
        throw new IllegalMoveError("bad-move");
      if (typeof covered !== "boolean") throw new IllegalMoveError("bad-move");
      if (Object.keys(r).some((k) => k !== "t" && k !== "slot" && k !== "covered"))
        throw new IllegalMoveError("bad-move");
      return { t: "play", slot, covered };
    }
    throw new IllegalMoveError("bad-move");
  }

  return {
    id: config.id,
    init,
    turn,
    legalMoves,
    applyMove,
    forfeit,
    result: (s) => s.result,
    view,
    parseMove,
  };
}
