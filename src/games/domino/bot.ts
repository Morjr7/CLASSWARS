// Computador adversário do dominó. Só enxerga a VISÃO (não vê a mão do aluno nem o monte).
// Difícil: determinização — sorteia várias distribuições possíveis das pedras escondidas,
// compatíveis com o que já foi jogado, comprado e passado, e simula o resto da mão.
import { createRng } from "../rng";
import type { Rng } from "../rng";
import type { BotLevel, GameBot, Seat } from "../types";
import { personaFromSeed, type Persona } from "../persona";
import { engine, fits, fullSet, isDouble, lineEnds, lineTiles, pips, tileKey } from "./engine";
import type { DominoMove, DominoState, DominoView, Tile } from "./engine";

function other(s: Seat): Seat {
  return s === 0 ? 1 : 0;
}

/** Números que o adversário com certeza NÃO tem (comprou ou passou com essas pontas). */
export function opponentVoids(view: DominoView): Set<number> {
  const opp = other(view.seat);
  let voids = new Set<number>();
  for (const e of view.log) {
    if (e.seat !== opp) continue;
    if (e.t === "draw") voids = new Set([e.ends[0], e.ends[1]]);
    else if (e.t === "pass") {
      voids.add(e.ends[0]);
      voids.add(e.ends[1]);
    }
  }
  return voids;
}

function endsAfter(view: DominoView, m: DominoMove): [number, number] {
  const ends = view.ends;
  if (!ends) return [m.tile[0], m.tile[1]];
  if (m.side === "left") {
    const outer = m.tile[0] === ends[0] ? m.tile[1] : m.tile[0];
    return [outer, ends[1]];
  }
  const outer = m.tile[0] === ends[1] ? m.tile[1] : m.tile[0];
  return [ends[0], outer];
}

/** Heurística de especialista: livrar pedras pesadas e buchas, manter opções, travar o adversário. */
export function heuristic(
  view: DominoView,
  m: DominoMove,
  voids: Set<number>,
  p?: Persona,
): number {
  const rest = view.myHand.filter((t) => tileKey(t) !== tileKey(m.tile));
  const [l, r] = endsAfter(view, m);
  // estilos: agressivo despeja pedras pesadas; cauteloso guarda opções; calculista trava
  const heavy = p ? 0.6 + p.aggression * 0.9 : 1;
  const keep = p ? 1.6 + p.caution * 1.8 : 2.5;
  const block = p ? 2.5 + (p.id === "calculista" ? 3 : p.aggression * 2) : 4;
  let score = pips(m.tile) * heavy;
  if (isDouble(m.tile)) score += p ? 3 + p.caution * 6 : 6;
  // saída da mão (mesa vazia): cada persona tem seu jeito de abrir
  if (!view.ends && p) {
    if (p.id === "imprevisivel" || p.id === "blefador") score += pips(m.tile) % 3 === 0 ? 5 : 0;
    if (p.id === "cauteloso") score -= pips(m.tile) * 0.4;
  }
  // opções que sobram para mim
  score += keep * rest.filter((t) => fits(t, l) || fits(t, r)).length;
  // controle: quantas pedras eu tenho com o número das pontas
  score +=
    1.2 * rest.filter((t) => fits(t, l)).length + 1.2 * rest.filter((t) => fits(t, r)).length;
  // deixa o adversário sem jogada
  if (voids.has(l)) score += block;
  if (voids.has(r)) score += block;
  if (voids.has(l) && voids.has(r)) score += 6;
  // bater é sempre ótimo
  if (rest.length === 0) score += 1000;
  return score;
}

function dedupe(moves: DominoMove[], view: DominoView): DominoMove[] {
  const seen = new Set<string>();
  const out: DominoMove[] = [];
  for (const m of moves) {
    const e = endsAfter(view, m);
    const k = `${tileKey(m.tile)}|${Math.min(e[0], e[1])}-${Math.max(e[0], e[1])}`;
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(m);
  }
  return out;
}

/** Monta um estado completo plausível (determinização) a partir da visão. */
export function determinize(view: DominoView, rng: Rng, voids: Set<number>): DominoState {
  const known = new Set<string>([
    ...view.myHand.map(tileKey),
    ...lineTiles(view.line).map(tileKey),
  ]);
  const unknown = fullSet().filter((t) => !known.has(tileKey(t)));
  const shuffled = rng.shuffle(unknown);
  const ok = shuffled.filter((t) => !voids.has(t[0]) && !voids.has(t[1]));
  const notOk = shuffled.filter((t) => voids.has(t[0]) || voids.has(t[1]));
  const opp = ok.slice(0, view.opponentCount);
  let bone = ok.slice(view.opponentCount).concat(notOk);
  if (opp.length < view.opponentCount) {
    const need = view.opponentCount - opp.length;
    opp.push(...bone.slice(0, need));
    bone = bone.slice(need);
  }
  bone = rng.shuffle(bone).slice(0, view.boneyardCount);
  const mine = view.myHand.map((t) => [t[0], t[1]] as Tile);
  return {
    v: 1,
    seed: "sim",
    target: 100000,
    mirror: false,
    handNo: view.handNo,
    hands: view.seat === 0 ? [mine, opp] : [opp, mine],
    boneyard: bone,
    line: JSON.parse(JSON.stringify(view.line)),
    turn: view.seat,
    opener: null,
    handStarter: view.handStarter,
    score: [0, 0],
    log: [],
    lastHand: null,
    timeouts: [0, 0],
    result: null,
    moveNo: 0,
  };
}

function rolloutPick(state: DominoState, seat: Seat, rng: Rng): DominoMove {
  const moves = engine.legalMoves(state, seat);
  let best = moves[0]!;
  let bestScore = -Infinity;
  const hand = state.hands[seat];
  for (const m of moves) {
    const ends = lineEnds(state.line);
    let s = pips(m.tile) + (isDouble(m.tile) ? 4 : 0) + rng.next() * 3;
    if (ends) {
      const end = m.side === "left" ? ends[0] : ends[1];
      const outer = m.tile[0] === end ? m.tile[1] : m.tile[0];
      s += 1.5 * hand.filter((t) => tileKey(t) !== tileKey(m.tile) && fits(t, outer)).length;
    }
    if (s > bestScore) {
      bestScore = s;
      best = m;
    }
  }
  return best;
}

/** Valor da mão simulada para `seat`: pontos ganhos menos pontos perdidos. */
function simulate(start: DominoState, seat: Seat, first: DominoMove, rng: Rng): number {
  const hand = start.handNo;
  let s = engine.applyMove(start, seat, first);
  let guard = 0;
  while (s.handNo === hand && !s.result && s.turn !== null && guard++ < 80) {
    const p = s.turn;
    s = engine.applyMove(s, p, rolloutPick(s, p, rng));
  }
  const lh = s.lastHand;
  if (!lh || lh.handNo !== hand) return 0;
  if (lh.winner === null) return 0;
  const v = lh.points + 8;
  return lh.winner === seat ? v : -v;
}

export function chooseDominoMove(
  view: DominoView,
  seat: Seat,
  level: BotLevel,
  rngSeed: string,
): DominoMove {
  const legal = view.legal;
  if (!legal.length) throw new Error("no-legal-moves");
  if (legal.length === 1) return legal[0]!;
  const rng = createRng(`${rngSeed}|domino-bot|${view.moveNo}|${view.handNo}`);
  const persona = personaFromSeed(rngSeed);
  const voids = opponentVoids(view);
  const moves = dedupe(legal, view);
  if (moves.length === 1) return moves[0]!;

  if (level === "facil") {
    if (rng.next() < 0.3 + persona.chaos * 0.25) return moves[rng.int(moves.length)]!;
    return moves.reduce((a, b) =>
      heuristic(view, b, voids, persona) > heuristic(view, a, voids, persona) ? b : a,
    );
  }

  const scored = moves
    .map((m) => ({ m, h: heuristic(view, m, voids, persona) + rng.next() * persona.chaos * 4 }))
    .sort((a, b) => b.h - a.h);

  if (level === "medio") {
    if (scored.length > 1 && rng.next() < 0.1 + persona.chaos * 0.2) return scored[1]!.m;
    return scored[0]!.m;
  }

  // difícil: determinização + simulação do resto da mão
  const samples = view.myHand.length + view.opponentCount > 10 ? 40 : 60;
  const totals = new Map<DominoMove, number>();
  for (const { m } of scored) totals.set(m, 0);
  for (let i = 0; i < samples; i++) {
    const det = determinize(view, rng, voids);
    for (const { m } of scored) {
      const v = simulate(det, seat, m, rng);
      totals.set(m, totals.get(m)! + v);
    }
  }
  let best = scored[0]!;
  let bestVal = -Infinity;
  for (const s of scored) {
    const val = totals.get(s.m)! / samples + s.h * 0.05;
    if (val > bestVal) {
      bestVal = val;
      best = s;
    }
  }
  return best.m;
}

export const bot: GameBot<DominoView, DominoMove> = {
  async chooseMove(view, seat, level, rngSeed) {
    return chooseDominoMove(view, seat, level, rngSeed);
  },
};
