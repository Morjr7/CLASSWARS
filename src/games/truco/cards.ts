// Baralho do truco (40 cartas: sem 8, 9, 10 e coringas) e força das cartas.
// Puro: sem React, sem Math.random. Roda no navegador e no servidor.

export const SUITS = ["o", "e", "c", "p"] as const; // ouros, espadas, copas, paus (ordem crescente das manilhas)
export type Suit = (typeof SUITS)[number];

/** Ordem das cartas comuns, da mais FRACA para a mais FORTE (também é a sequência circular da vira). */
export const RANKS = ["4", "5", "6", "7", "Q", "J", "K", "A", "2", "3"] as const;
export type Rank = (typeof RANKS)[number];

/** Carta = valor + naipe, ex.: "4p" (4 de paus, o zap), "Ae" (ás de espadas), "7c". */
export type Card = `${Rank}${Suit}`;

export const DECK: readonly Card[] = RANKS.flatMap((r) => SUITS.map((s) => `${r}${s}` as Card));

const CARD_SET = new Set<string>(DECK);
export function isCard(x: unknown): x is Card {
  return typeof x === "string" && CARD_SET.has(x);
}

export function rankOf(c: Card): Rank {
  return c.slice(0, -1) as Rank;
}
export function suitOf(c: Card): Suit {
  return c.slice(-1) as Suit;
}
export function isRedSuit(s: Suit) {
  return s === "o" || s === "c";
}

/** Manilha do truco paulista: o valor seguinte ao da vira (4-5-6-7-Q-J-K-A-2-3, circular). */
export function manilhaRankFromVira(vira: Card): Rank {
  const i = RANKS.indexOf(rankOf(vira));
  return RANKS[(i + 1) % RANKS.length] as Rank;
}

/** Regra de manilhas da variante. */
export type ManilhaRule =
  | { kind: "vira" }
  /** Lista fixa, da MAIS FORTE para a mais fraca (truco mineiro). */
  | { kind: "fixed"; cards: readonly Card[] };

/**
 * Força de uma carta: comuns 0..9 (pela ordem RANKS; mesmo valor = empate),
 * manilhas 100+ (nunca empatam). Carta encoberta vale -1 (perde para qualquer carta).
 */
export function cardStrength(card: Card, rule: ManilhaRule, vira: Card | null): number {
  if (rule.kind === "fixed") {
    const i = rule.cards.indexOf(card);
    if (i >= 0) return 100 + (rule.cards.length - i);
  } else if (vira) {
    const m = manilhaRankFromVira(vira);
    if (rankOf(card) === m) return 100 + SUITS.indexOf(suitOf(card)) + 1;
  }
  return RANKS.indexOf(rankOf(card));
}

export function isManilha(card: Card, rule: ManilhaRule, vira: Card | null) {
  return cardStrength(card, rule, vira) >= 100;
}

/** Nome popular da manilha (zap, copas, espadilha/espadas, pica-fumo) para a interface. */
export function manilhaName(card: Card, rule: ManilhaRule, vira: Card | null):
  | "zap"
  | "copas"
  | "espadilha"
  | "espadas"
  | "picafumo"
  | null {
  if (!isManilha(card, rule, vira)) return null;
  switch (suitOf(card)) {
    case "p":
      return "zap";
    case "c":
      return "copas";
    case "e":
      return rule.kind === "fixed" ? "espadilha" : "espadas";
    case "o":
      return "picafumo";
  }
}
