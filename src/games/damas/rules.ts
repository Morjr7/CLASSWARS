// Regras das damas brasileiras (docs/arquitetura-partidas.md §3.2) em forma "crua" e rápida,
// usada pelo motor (engine.ts) e pelo bot (bot.ts). TypeScript puro, sem React.
//
// Tabuleiro: 64 casas, índice = fileira*8 + coluna (fileira 0 = "1", coluna 0 = "a").
// Casas jogáveis (escuras): (coluna + fileira) par → a1 é escura (canto esquerdo de cada jogador).
// Valores: 0 vazio · 1 peça branca · 2 dama branca · -1 peça preta · -2 dama preta.
// Brancas (seat 0) começam embaixo (fileiras 1–3) e andam para cima.

export type Cell = -2 | -1 | 0 | 1 | 2;
export type RawBoard = Int8Array;

export interface RawMove {
  /** casas visitadas, da origem ao destino final */
  path: number[];
  /** casas das peças capturadas, na ordem */
  captures: number[];
  /** a peça vira dama no fim do lance */
  promotes: boolean;
}

export const FILES = "abcdefgh";
export const DIRS: readonly [number, number][] = [
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];

export const isDark = (idx: number) => ((idx & 7) + (idx >> 3)) % 2 === 0;
export const sqName = (idx: number) => `${FILES[idx & 7]}${(idx >> 3) + 1}`;
export function sqIndex(name: string): number {
  if (!/^[a-h][1-8]$/.test(name)) return -1;
  return (Number(name[1]) - 1) * 8 + FILES.indexOf(name[0] as string);
}
export const DARK_SQUARES: number[] = Array.from({ length: 64 }, (_, i) => i).filter(isDark);

export function initialBoard(): RawBoard {
  const b = new Int8Array(64);
  for (const i of DARK_SQUARES) {
    const rank = i >> 3;
    if (rank <= 2) b[i] = 1;
    else if (rank >= 5) b[i] = -1;
  }
  return b;
}

const CHARS: Record<string, Cell> = { ".": 0, w: 1, W: 2, b: -1, B: -2 };
export function boardToString(b: RawBoard): string {
  let s = "";
  for (let i = 0; i < 64; i++) {
    const v = b[i];
    s += v === 1 ? "w" : v === 2 ? "W" : v === -1 ? "b" : v === -2 ? "B" : ".";
  }
  return s;
}
export function boardFromString(s: string): RawBoard {
  const b = new Int8Array(64);
  for (let i = 0; i < 64; i++) b[i] = CHARS[s[i] ?? "."] ?? 0;
  return b;
}

/** sinal do lado: brancas +1, pretas -1 */
export type Side = 1 | -1;

function step(idx: number, dr: number, df: number): number {
  const r = (idx >> 3) + dr;
  const f = (idx & 7) + df;
  if (r < 0 || r > 7 || f < 0 || f > 7) return -1;
  return r * 8 + f;
}

// Tabela de raios pré-calculada: RAYS[idx][d] = casas na direção d até a borda.
const RAYS: number[][][] = Array.from({ length: 64 }, (_, idx) =>
  DIRS.map(([dr, df]) => {
    const out: number[] = [];
    let cur = step(idx, dr, df);
    while (cur !== -1) {
      out.push(cur);
      cur = step(cur, dr, df);
    }
    return out;
  }),
);

const promotionRank = (side: Side) => (side === 1 ? 7 : 0);

/**
 * Busca todas as sequências de captura a partir de `from`.
 * As peças capturadas continuam no tabuleiro até o fim do lance (bloqueiam e não podem ser puladas de novo).
 * A peça comum captura para frente e para trás; se chegar à última fileira no meio da captura e puder
 * continuar capturando, continua como peça comum (não vira dama).
 */
function captureSequences(b: RawBoard, from: number, side: Side, isKing: boolean, out: RawMove[]) {
  const path = [from];
  const caps: number[] = [];
  const captured = new Uint8Array(64);
  const piece = b[from] as number;
  b[from] = 0; // a casa de origem fica livre durante o lance

  const dfs = (cur: number) => {
    let extended = false;
    for (let d = 0; d < 4; d++) {
      const ray = RAYS[cur]![d]!;
      if (isKing) {
        let i = 0;
        while (i < ray.length && b[ray[i]!] === 0) i++;
        if (i >= ray.length) continue;
        const victim = ray[i]!;
        const v = b[victim]!;
        if (v * side >= 0 || captured[victim]) continue; // própria peça, ou já capturada (não pula duas vezes)
        let j = i + 1;
        while (j < ray.length && b[ray[j]!] === 0) {
          const land = ray[j]!;
          extended = true;
          captured[victim] = 1;
          caps.push(victim);
          path.push(land);
          dfs(land);
          path.pop();
          caps.pop();
          captured[victim] = 0;
          j++;
        }
      } else {
        if (ray.length < 2) continue;
        const victim = ray[0]!;
        const land = ray[1]!;
        const v = b[victim]!;
        if (v * side >= 0 || captured[victim] || b[land] !== 0) continue;
        extended = true;
        captured[victim] = 1;
        caps.push(victim);
        path.push(land);
        dfs(land);
        path.pop();
        caps.pop();
        captured[victim] = 0;
      }
    }
    if (!extended && caps.length > 0) {
      out.push({
        path: path.slice(),
        captures: caps.slice(),
        promotes: !isKing && cur >> 3 === promotionRank(side),
      });
    }
  };
  dfs(from);
  b[from] = piece;
}

/** Todos os lances legais do lado `side`, já aplicando captura obrigatória e lei da maioria. */
export function generateMoves(b: RawBoard, side: Side): RawMove[] {
  const caps: RawMove[] = [];
  for (const i of DARK_SQUARES) {
    const v = b[i]!;
    if (v * side <= 0) continue;
    captureSequences(b, i, side, Math.abs(v) === 2, caps);
  }
  if (caps.length > 0) {
    let max = 0;
    for (const m of caps) if (m.captures.length > max) max = m.captures.length;
    const seen = new Set<string>();
    const out: RawMove[] = [];
    for (const m of caps) {
      if (m.captures.length !== max) continue;
      const key = m.path.join(",");
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(m);
    }
    return out;
  }
  const out: RawMove[] = [];
  const fwd = side === 1 ? 1 : -1;
  for (const i of DARK_SQUARES) {
    const v = b[i]!;
    if (v * side <= 0) continue;
    if (Math.abs(v) === 2) {
      for (let d = 0; d < 4; d++) {
        for (const t of RAYS[i]![d]!) {
          if (b[t] !== 0) break;
          out.push({ path: [i, t], captures: [], promotes: false });
        }
      }
    } else {
      for (const df of [-1, 1]) {
        const t = step(i, fwd, df);
        if (t !== -1 && b[t] === 0) {
          out.push({ path: [i, t], captures: [], promotes: t >> 3 === promotionRank(side) });
        }
      }
    }
  }
  return out;
}

/** Aplica o lance (sem validar) num tabuleiro novo. */
export function applyRaw(b: RawBoard, m: RawMove): RawBoard {
  const nb = new Int8Array(b);
  const from = m.path[0]!;
  const to = m.path[m.path.length - 1]!;
  let piece = nb[from]!;
  nb[from] = 0;
  for (const c of m.captures) nb[c] = 0;
  if (m.promotes) piece = piece > 0 ? 2 : -2;
  nb[to] = piece;
  return nb;
}

/** Aplica e desfaz no mesmo array (para a busca do bot, sem alocar). */
export function makeInPlace(b: RawBoard, m: RawMove): Int8Array {
  const from = m.path[0]!;
  const to = m.path[m.path.length - 1]!;
  const saved = new Int8Array(m.captures.length + 1);
  const piece = b[from]!;
  saved[0] = piece;
  m.captures.forEach((c, k) => {
    saved[k + 1] = b[c]!;
    b[c] = 0;
  });
  b[from] = 0;
  b[to] = m.promotes ? (piece > 0 ? 2 : -2) : piece;
  return saved;
}
export function unmakeInPlace(b: RawBoard, m: RawMove, saved: Int8Array) {
  const from = m.path[0]!;
  const to = m.path[m.path.length - 1]!;
  b[to] = 0;
  b[from] = saved[0]!;
  m.captures.forEach((c, k) => {
    b[c] = saved[k + 1]!;
  });
}
