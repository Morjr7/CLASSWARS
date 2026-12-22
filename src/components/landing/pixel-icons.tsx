/*
 * Ícones dos 6 jogos em pixel art 12×12, como as matrizes de LED de um placar.
 * Monocromáticos (currentColor). Cada linha vira retângulos contínuos para manter o SVG leve.
 */
const ART: Record<string, string[]> = {
  xadrez: [
    ".....#.#....",
    ".....####...",
    "....######..",
    "...##.#####.",
    "..#########.",
    ".##########.",
    ".###..#####.",
    "......#####.",
    ".....######.",
    "....#######.",
    "...########.",
    "..##########",
  ],
  damas: [
    "....####....",
    "..########..",
    ".##########.",
    ".###....###.",
    "###......###",
    "###..##..###",
    "###..##..###",
    "###......###",
    ".###....###.",
    ".##########.",
    "..########..",
    "....####....",
  ],
  domino: [
    "..########..",
    "..#.######..",
    "..########..",
    "..######.#..",
    "..########..",
    "..#......#..",
    "..########..",
    "..#.####.#..",
    "..########..",
    "..#.####.#..",
    "..########..",
    "............",
  ],
  "batalha-naval": [
    "............",
    ".....#......",
    ".....##.....",
    ".....#......",
    "....###.....",
    "...#####....",
    ".##########.",
    "############",
    ".##########.",
    "..########..",
    "............",
    "#.#.#.#.#.#.",
  ],
  "truco-paulista": [
    ".#########..",
    ".#.......#..",
    ".#...#...#..",
    ".#..###..#..",
    ".#.#####.#..",
    ".#.#####.#..",
    ".#..###..#..",
    ".#...#...#..",
    ".#.......#..",
    ".#########..",
    "..........#.",
    "..#########.",
  ],
  "truco-mineiro": [
    ".#########..",
    ".#.......#..",
    ".#..###..#..",
    ".#..###..#..",
    ".#.#####.#..",
    ".#.#####.#..",
    ".#...#...#..",
    ".#..###..#..",
    ".#.......#..",
    ".#########..",
    "..........#.",
    "..#########.",
  ],
};

export const GAME_IDS = [
  "xadrez",
  "damas",
  "domino",
  "batalha-naval",
  "truco-paulista",
  "truco-mineiro",
] as const;
export type GameId = (typeof GAME_IDS)[number];

function runs(rows: string[]) {
  const out: { x: number; y: number; w: number }[] = [];
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      if (row[x] !== "#") {
        x++;
        continue;
      }
      let w = 0;
      while (row[x + w] === "#") w++;
      out.push({ x, y, w });
      x += w;
    }
  });
  return out;
}
const RUNS = Object.fromEntries(Object.entries(ART).map(([k, v]) => [k, runs(v)]));

export function PixelGameIcon({ game, size = 36 }: { game: string; size?: number }) {
  const parts = RUNS[game] ?? [];
  return (
    <svg
      className="cw-pixel-icon"
      width={size}
      height={size}
      viewBox="0 0 12 12"
      shapeRendering="crispEdges"
      fill="currentColor"
      aria-hidden="true"
    >
      {parts.map((r, i) => (
        <rect
          key={i}
          x={r.x}
          y={r.y}
          width={r.w}
          height={1}
          style={{ "--row": r.y } as React.CSSProperties}
        />
      ))}
    </svg>
  );
}
