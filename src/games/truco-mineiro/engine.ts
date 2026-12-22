// Truco mineiro 1×1 — regras em docs/arquitetura-partidas.md §3.6.
import { createTrucoEngine, type TrucoConfig } from "../truco/core";

export const trucoMineiroConfig: TrucoConfig = {
  id: "truco-mineiro",
  // Manilhas fixas, sem vira: 4 de paus (zap) > 7 de copas > A de espadas (espadilha) > 7 de ouros (pica-fumo).
  manilhas: { kind: "fixed", cards: ["4p", "7c", "Ae", "7o"] },
  // mão 2 · truco 4 · seis 6 · nove 10 · doze 12
  ladder: [2, 4, 6, 10, 12],
  // mão de dez (vale 4; correr dá 2 ao adversário); 10 a 10 = mão de ferro (no escuro)
  lastHandAt: 10,
  lastHandStake: 4,
  coveredFrom: 2,
  target: 12,
  maxTimeouts: 3,
};

export const engine = createTrucoEngine(trucoMineiroConfig);
