// Bot do truco: só recebe a VISÃO do jogador (não vê as cartas do adversário).
// Médio/difícil usam determinização: sorteiam várias distribuições possíveis das cartas escondidas,
// simulam o resto da mão e escolhem a jogada que mais vence. Blefe ocasional e erro proposital por nível.
import { createRng, type Rng } from "../rng";
import type { BotLevel, GameBot, GameEngine, Seat } from "../types";
import { DECK, cardStrength, type Card, type ManilhaRule } from "./cards";
import type { Round, TrucoMove, TrucoState, TrucoView } from "./core";
import { personaFromSeed } from "../persona";

interface LevelCfg {
  /** chance de uma jogada aleatória (erro proposital) */
  error: number;
  /** distribuições sorteadas (0 = só heurística) */
  samples: number;
  /** chance de blefar (pedir truco com mão fraca) */
  bluff: number;
  /** probabilidade mínima de vitória para pedir truco */
  raiseAt: number;
  /** desconto na estimativa quando o adversário pediu (o pedido é informação) */
  respect: number;
}

const LEVELS: Record<BotLevel, LevelCfg> = {
  facil: { error: 0.3, samples: 0, bluff: 0.04, raiseAt: 0.8, respect: 1 },
  medio: { error: 0.1, samples: 24, bluff: 0.08, raiseAt: 0.7, respect: 0.9 },
  dificil: { error: 0.02, samples: 90, bluff: 0.12, raiseAt: 0.64, respect: 0.82 },
};

const other = (s: Seat): Seat => (s === 0 ? 1 : 0);

function ruleOf(v: TrucoView): ManilhaRule {
  return v.fixedManilhas ? { kind: "fixed", cards: v.fixedManilhas } : { kind: "vira" };
}

/** Força de 0 a 1 (comuns até ~0.8; manilhas acima). */
function power(c: Card, rule: ManilhaRule, vira: Card | null) {
  const s = cardStrength(c, rule, vira);
  return s >= 100 ? 0.85 + (s - 100) * 0.0375 : (s / 9) * 0.8;
}

type Moves = TrucoMove[];

/** Escolha de carta "gulosa" (usada nas simulações e como base do nível médio). */
function greedyPlay(state: TrucoState, seat: Seat, legal: Moves, rule: ManilhaRule): TrucoMove {
  const plays = legal.filter(
    (m): m is Extract<TrucoMove, { t: "play" }> => m.t === "play" && !m.covered,
  );
  const covers = legal.filter(
    (m): m is Extract<TrucoMove, { t: "play" }> => m.t === "play" && m.covered,
  );
  if (plays.length === 0) return legal[0] as TrucoMove;
  const str = (m: { slot: number }) =>
    cardStrength(state.hands[seat][m.slot] as Card, rule, state.vira);
  const sorted = plays.slice().sort((a, b) => str(a) - str(b));
  const weakest = sorted[0] as TrucoMove;
  const strongest = sorted[sorted.length - 1] as TrucoMove;
  const round = state.rounds[state.rounds.length - 1] as Round;
  const opp = round.plays[other(seat)];
  if (!opp) {
    if (state.rounds.length > 1) return strongest;
    const nonManilha = sorted.filter((m) => str(m) < 100);
    return (nonManilha[nonManilha.length - 1] ?? weakest) as TrucoMove;
  }
  const oppStr = opp.covered ? -1 : cardStrength(opp.card, rule, state.vira);
  const winner = sorted.find((m) => str(m) > oppStr);
  if (winner) return winner;
  const tie = sorted.find((m) => str(m) === oppStr);
  const prev = state.rounds[0]?.winner;
  // empatar só ajuda se eu ganhei a 1ª (ou se é a 1ª rodada)
  if (tie && (state.rounds.length === 1 || prev === seat)) return tie;
  const dump = covers.find((m) => m.slot === (weakest as { slot: number }).slot);
  return dump ?? weakest;
}

/** Monta um estado completo plausível a partir da visão, sorteando as cartas escondidas. */
function determinize(v: TrucoView, seat: Seat, rng: Rng): TrucoState {
  const known = new Set<string>();
  for (const c of v.hand) if (c && c !== "hidden") known.add(c);
  if (v.vira) known.add(v.vira);
  for (const r of v.rounds) for (const p of r.plays) if (p?.card) known.add(p.card);
  const pool = rng.shuffle(DECK.filter((c) => !known.has(c)));
  let k = 0;
  const draw = () => pool[k++] as Card;
  const mine = v.hand.map((c) => (c === null ? null : c === "hidden" ? draw() : c));
  const rounds: Round[] = v.rounds.map((r) => ({
    leader: r.leader,
    winner: r.winner,
    plays: r.plays.map((p) =>
      p ? { card: p.card ?? draw(), covered: p.covered } : null,
    ) as Round["plays"],
  }));
  const theirs: (Card | null)[] = [null, null, null];
  for (let i = 0; i < v.oppCards; i++) theirs[i] = draw();
  const hands: TrucoState["hands"] = seat === 0 ? [mine, theirs] : [theirs, mine];
  return {
    v: 1,
    id: v.id,
    seed: "simulacao",
    handNo: v.handNo,
    score: [v.score[0], v.score[1]],
    handStarter: v.handStarter,
    hands,
    vira: v.vira,
    rounds,
    phase: v.phase === "over" ? "play" : v.phase,
    toPlay: v.toPlay,
    level: v.level,
    lastRaiser: v.lastRaiser,
    pending: v.pending ? { by: v.pending.by, level: v.pending.level } : null,
    special: v.special,
    decider: v.decider,
    stake: v.stake,
    timeouts: [0, 0],
    lastHand: null,
    result: null,
  };
}

/** Joga o resto da mão com a política gulosa. 1 = `seat` levou, 0 = perdeu, 0.5 = ninguém. */
function rollout(
  engine: GameEngine<TrucoState, TrucoMove, TrucoView>,
  s0: TrucoState,
  seat: Seat,
  rule: ManilhaRule,
) {
  let s = s0;
  // pedidos pendentes/decisão contam como aceitos na simulação
  if (s.phase !== "play") s = { ...s, phase: "play", pending: null };
  const hand = s.handNo;
  for (let guard = 0; guard < 12 && s.handNo === hand && !s.result; guard++) {
    const who = engine.turn(s);
    if (who === null) break;
    const legal = engine.legalMoves(s, who).filter((m) => m.t === "play");
    s = engine.applyMove(s, who, greedyPlay(s, who, legal, rule));
  }
  const w = s.lastHand?.winner;
  return w === undefined || w === null ? 0.5 : w === seat ? 1 : 0;
}

/** Estimativa heurística (nível fácil e desempate). */
function heuristicWin(v: TrucoView, seat: Seat) {
  const rule = ruleOf(v);
  const cards = v.hand.filter((c): c is Card => c !== null && c !== "hidden");
  if (cards.length === 0) return 0.5;
  const ps = cards.map((c) => power(c, rule, v.vira)).sort((a, b) => b - a);
  let won = 0;
  let lost = 0;
  for (const r of v.rounds) {
    if (r.winner === seat) won++;
    else if (r.winner !== null && r.winner !== "tie") lost++;
  }
  const top = ps[0] ?? 0;
  const second = ps[1] ?? top;
  const p = 0.25 + top * 0.45 + second * 0.2 + won * 0.25 - lost * 0.25;
  return Math.max(0.02, Math.min(0.98, p));
}

export function createTrucoBot(engine: GameEngine<TrucoState, TrucoMove, TrucoView>): GameBot<
  TrucoView,
  TrucoMove
> & {
  chooseSync(view: TrucoView, seat: Seat, level: BotLevel, rngSeed: string): TrucoMove;
} {
  function chooseSync(v: TrucoView, seat: Seat, level: BotLevel, rngSeed: string): TrucoMove {
    const legal = v.legal;
    if (legal.length === 0) throw new Error("bot-sem-jogadas");
    const cfg = LEVELS[level] ?? LEVELS.medio;
    const rng = createRng(`bot|${rngSeed}|${v.handNo}|${v.rounds.length}|${v.phase}`);
    const rule = ruleOf(v);
    const has = (t: TrucoMove["t"]) => legal.find((m) => m.t === t);
    const plays = legal.filter((m) => m.t === "play");

    // Mão de ferro: ninguém vê nada, qualquer carta.
    if (v.special === "iron" && plays.length > 0) return plays[rng.int(plays.length)] as TrucoMove;

    // Erro proposital
    if (rng.next() < cfg.error) {
      const pool = legal.filter((m) => !(m.t === "play" && m.covered));
      return (pool[rng.int(pool.length)] ?? legal[0]) as TrucoMove;
    }

    // Estimativa de vitória da mão (e melhor carta) por determinização
    const scores = new Map<string, number>();
    let p = heuristicWin(v, seat);
    if (cfg.samples > 0) {
      let sum = 0;
      for (let i = 0; i < cfg.samples; i++) {
        const s = determinize(v, seat, rng);
        if (v.phase === "play" && v.toPlay === seat && plays.length > 0) {
          let best = 0;
          for (const m of plays) {
            const after = engine.applyMove({ ...s, phase: "play", pending: null }, seat, m);
            const r =
              after.handNo !== s.handNo
                ? after.lastHand?.winner === seat
                  ? 1
                  : after.lastHand?.winner === null
                    ? 0.5
                    : 0
                : rollout(engine, after, seat, rule);
            const key = JSON.stringify(m);
            scores.set(key, (scores.get(key) ?? 0) + r);
            best = Math.max(best, r);
          }
          sum += best;
        } else {
          sum += rollout(engine, s, seat, rule);
        }
      }
      p = sum / cfg.samples;
    }

    const myPts = v.score[seat];
    const oppPts = v.score[other(seat)];
    const persona = personaFromSeed(rngSeed);
    // placar: perdendo fica mais ousado, ganhando joga mais seguro
    const gap = (oppPts - myPts) / Math.max(1, v.target);
    const boldness = Math.max(-0.3, Math.min(0.4, gap * 1.2));
    const bluff = Math.min(0.6, cfg.bluff * (0.4 + persona.bluff * 2.2) * (1 + boldness * 1.5));
    const raiseAt = cfg.raiseAt + (persona.caution - 0.5) * 0.12 - boldness * 0.15;

    // Mão de onze / dez: risco = o que perde se jogar e perder vs. o que entrega correndo
    if (v.phase === "decide") {
      const oppNear = v.target - oppPts <= 3; // adversário perto de fechar
      let th = 0.42 + (persona.caution - 0.5) * 0.12 - boldness * 0.2;
      if (oppNear) th -= 0.08; // correr dá pontos a quem já está quase lá
      return (p >= th ? has("accept") : has("run")) ?? (legal[0] as TrucoMove);
    }

    // Responder a um pedido
    if (v.phase === "respond" && v.pending) {
      const pAdj = p * cfg.respect;
      const vNew = v.pending.value;
      const vPrev = v.ladder[v.pending.level - 1] ?? 0;
      // se correr entrega a partida, aceita sempre
      if (oppPts + vPrev >= v.target) return has("accept") as TrucoMove;
      const raise = has("raise");
      if (raise && (pAdj > 0.8 || (pAdj > 0.45 && rng.next() < bluff))) return raise;
      // blefe de volta: mão fraca, mas aumenta de cara-de-pau às vezes
      if (raise && pAdj < 0.3 && rng.next() < bluff * 0.35) return raise;
      const threshold = (1 - vPrev / vNew) / 2 + 0.05 + (persona.caution - 0.5) * 0.1 - boldness * 0.1;
      // mão média: o cauteloso às vezes corre mesmo assim
      if (pAdj >= threshold && pAdj < threshold + 0.12 && rng.next() < persona.caution * 0.25)
        return (has("run") ?? has("accept")) as TrucoMove;
      return (pAdj >= threshold ? has("accept") : has("run")) ?? (legal[0] as TrucoMove);
    }

    // Pedir truco na vez de jogar
    const raise = has("raise");
    if (raise && v.nextStake !== null) {
      const enough = myPts + v.stake >= v.target; // já ganha a partida com o valor atual
      // "trucar no escuro": antes de qualquer carta na mesa, por pura provocação
      const dark =
        v.rounds.length === 1 &&
        v.rounds[0]!.plays.every((x) => !x) &&
        rng.next() < persona.bluff * 0.12 * (1 + boldness);
      const wantRaise = dark || p >= raiseAt || (p > 0.15 && rng.next() < bluff);
      if (!enough && wantRaise && rng.next() < 0.75 + persona.aggression * 0.2) return raise;
    }

    // Escolher a carta
    if (plays.length > 0) {
      if (scores.size > 0) {
        const strOf = (m: TrucoMove) =>
          m.t === "play"
            ? m.covered
              ? -2
              : cardStrength(v.hand[m.slot] as Card, rule, v.vira)
            : 0;
        let bestMove = plays[0] as TrucoMove;
        let bestScore = -1;
        for (const m of plays) {
          const sc = scores.get(JSON.stringify(m)) ?? 0;
          // empate: guarda a carta forte
          if (
            sc > bestScore + 1e-9 ||
            (Math.abs(sc - bestScore) < 1e-9 && strOf(m) < strOf(bestMove))
          ) {
            bestScore = sc;
            bestMove = m;
          }
        }
        return bestMove;
      }
      const s = determinize(v, seat, rng);
      return greedyPlay(s, seat, plays, rule);
    }
    return legal[0] as TrucoMove;
  }

  return {
    chooseSync,
    async chooseMove(view, seat, level, rngSeed) {
      return chooseSync(view, seat, level, rngSeed);
    },
  };
}
