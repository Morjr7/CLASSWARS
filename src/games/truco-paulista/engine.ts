// Truco paulista 1×1 — regras em docs/arquitetura-partidas.md §3.5.
import { createTrucoEngine, type TrucoConfig } from "../truco/core";

export const trucoPaulistaConfig: TrucoConfig = {
  id: "truco-paulista",
  // Manilhas pela vira: valor seguinte ao da vira; paus (zap) > copas > espadas > ouros (pica-fumo).
  manilhas: { kind: "vira" },
  // mão 1 · truco 3 · seis 6 · nove 9 · doze 12
  ladder: [1, 3, 6, 9, 12],
  // mão de onze (vale 3; correr dá 1 ao adversário); 11 a 11 = mão de ferro
  lastHandAt: 11,
  lastHandStake: 3,
  // carta encoberta a partir da 2ª rodada
  coveredFrom: 2,
  target: 12,
  maxTimeouts: 3,
};

export const engine = createTrucoEngine(trucoPaulistaConfig);
