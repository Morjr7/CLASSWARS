// Utilidades de teste do truco (não usadas em produção).
import type { GameEngine, Seat } from "../types";
import { createRng } from "../rng";
import type { Card } from "./cards";
import type { TrucoMove, TrucoState, TrucoView } from "./core";

export type TrucoEngine = GameEngine<TrucoState, TrucoMove, TrucoView>;

/** Estado de teste: mãos e vira escolhidas a dedo, 1ª rodada, quem começa = `starter`. */
export function rig(
  engine: TrucoEngine,
  opts: { hands: [Card[], Card[]]; vira?: Card | null; starter?: Seat; score?: [number, number] },
): TrucoState {
  const s = engine.init("teste");
  const starter = opts.starter ?? 0;
  return {
    ...s,
    hands: [opts.hands[0].slice(), opts.hands[1].slice()],
    vira: opts.vira === undefined ? s.vira : opts.vira,
    handStarter: starter,
    toPlay: starter,
    rounds: [{ leader: starter, plays: [null, null], winner: null }],
    score: opts.score ?? [0, 0],
  };
}

export function play(
  engine: TrucoEngine,
  s: TrucoState,
  seat: Seat,
  slot: number,
  covered = false,
) {
  return engine.applyMove(s, seat, { t: "play", slot, covered });
}

/** Todas as cartas que aparecem num JSON. */
export function cardsIn(json: string): string[] {
  return json.match(/"([4567QJKA23][oecp])"/g)?.map((x) => x.slice(1, -1)) ?? [];
}

/** Confere que a visão de `seat` só mostra cartas que ele pode ver. */
export function assertNoLeak(s: TrucoState, v: TrucoView, seat: Seat) {
  const allowed = new Set<string>();
  for (const c of s.hands[seat]) if (c && s.special !== "iron") allowed.add(c);
  if (s.vira) allowed.add(s.vira);
  for (const c of v.fixedManilhas ?? []) allowed.add(c);
  const rounds = [...s.rounds, ...(s.lastHand?.rounds ?? [])];
  for (const r of rounds)
    r.plays.forEach((p, owner) => {
      if (p && (!p.covered || owner === seat)) allowed.add(p.card);
    });
  if (s.lastHand?.vira) allowed.add(s.lastHand.vira);
  const json = JSON.stringify(v);
  if (json.includes(s.seed) && s.seed.length > 3) throw new Error("seed vazou");
  for (const c of cardsIn(json)) if (!allowed.has(c)) throw new Error(`vazou ${c} para ${seat}`);
}

/** Partida aleatória completa (jogadas legais sorteadas). */
export function randomGame(engine: TrucoEngine, seed: string, checkViews = false) {
  const rng = createRng(`fuzz|${seed}`);
  let s = engine.init(seed);
  let steps = 0;
  while (!engine.result(s)) {
    const seat = engine.turn(s);
    if (seat === null) throw new Error("sem vez e sem resultado");
    const moves = engine.legalMoves(s, seat);
    if (moves.length === 0) throw new Error("sem jogadas");
    if (engine.legalMoves(s, seat === 0 ? 1 : 0).length !== 0)
      throw new Error("os dois podem jogar");
    // pedidos com menos frequência para as partidas não acabarem só em truco
    const raise = moves.find((m) => m.t === "raise");
    const nonRaise = moves.filter((m) => m.t !== "raise");
    const pick =
      raise && (nonRaise.length === 0 || rng.next() < 0.15)
        ? raise
        : (nonRaise[rng.int(nonRaise.length)] ?? moves[0]);
    s = engine.applyMove(s, seat, pick as TrucoMove);
    if (checkViews) {
      assertNoLeak(s, engine.view(s, 0), 0);
      assertNoLeak(s, engine.view(s, 1), 1);
    }
    if (++steps > 5000) throw new Error("partida não termina");
  }
  return s;
}
