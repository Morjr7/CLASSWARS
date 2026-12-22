// Pareamento da fila ranqueada (docs §2.6 item 1). Lógica pura.
import { MATCHMAKING } from "./config";

export interface QueueEntry {
  userId: string;
  rating: number;
  joinedAt: number;
  lastPollAt: number;
  matchId: string | null;
}

/** Diferença de rating aceita depois de esperar `waitedMs`. Abre a cada 10 s. */
export function ratingWindow(waitedMs: number): number {
  const steps = Math.floor(Math.max(0, waitedMs) / MATCHMAKING.stepMs);
  return Math.min(MATCHMAKING.maxWindow, MATCHMAKING.baseWindow + steps * MATCHMAKING.stepWindow);
}

/**
 * Escolhe o adversário para `me`: mesmo jogo (já filtrado), ainda esperando, ativo, não é ele mesmo,
 * sem bloqueio entre os dois, e com rating dentro da janela dos DOIS. Prefere o mais próximo; empate → quem espera há mais tempo.
 */
export function pickOpponent(me: QueueEntry, candidates: QueueEntry[], blocked: ReadonlySet<string>, now: number): QueueEntry | null {
  const myWindow = ratingWindow(now - me.joinedAt);
  let best: QueueEntry | null = null;
  let bestDiff = Infinity;
  for (const c of candidates) {
    if (c.userId === me.userId || c.matchId !== null || blocked.has(c.userId)) continue;
    if (now - c.lastPollAt > MATCHMAKING.staleMs) continue;
    const diff = Math.abs(c.rating - me.rating);
    if (diff > Math.min(myWindow, ratingWindow(now - c.joinedAt))) continue;
    if (diff < bestDiff || (diff === bestDiff && best && c.joinedAt < best.joinedAt)) {
      best = c;
      bestDiff = diff;
    }
  }
  return best;
}
