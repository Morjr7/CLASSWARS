// Frases prontas de provocação saudável (docs §3.7). Não são jogadas do motor: entram no chat de
// mensagens prontas da partida. Os textos ficam em src/locales/features/truco.json (truco.phrases.*).
export const TRUCO_PHRASES = [
  "vem",
  "medo",
  "desce",
  "trucoMarreco",
  "peseis",
  "correNao",
  "boa",
  "deNovo",
] as const;
export type TrucoPhrase = (typeof TRUCO_PHRASES)[number];
export const trucoPhraseKey = (p: TrucoPhrase) => `truco.phrases.${p}`;
