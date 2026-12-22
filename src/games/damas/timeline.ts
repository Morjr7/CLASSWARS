// Linha do tempo de um lance de damas (função pura, usada pelo tabuleiro e pelos sons).
// Tempos do catálogo (docs/referencias/jogos.md §2): 150ms por salto na captura, 40ms de pausa entre
// saltos, capturadas a 30% até o fim e saindo juntas em 140ms; lance simples ~200ms (Lidraughts).

/** agachada antes de sair */
export const CROUCH = 60;
/** assentamento depois do pouso */
export const LAND = 150;
/** um salto de captura */
export const HOP = 150;
/** pausa entre saltos da captura múltipla */
export const HOP_PAUSE = 40;
/** capturadas saindo juntas no fim do lance */
export const VANISH = 140;
/** deslize de um lance simples */
export const SLIDE = 200;
/** a coroa aparece no meio do giro de 500ms */
export const CROWN_AT = 250;

const diag = (a: string | undefined, b: string | undefined) =>
  a && b ? Math.abs(a.charCodeAt(0) - b.charCodeAt(0)) : 0;

/** Duração de um trecho: salto de captura ou deslize (a dama voa longe um pouco mais devagar). */
export function segDuration(d: number, cap: boolean) {
  return cap
    ? Math.min(230, HOP + 12 * Math.max(0, d - 2))
    : Math.min(320, SLIDE + 25 * Math.max(0, d - 1));
}

/** Início/duração de cada trecho, instante em que cada capturada é atingida e o pouso final. */
export function moveTimeline(path: string[], captures: string[]) {
  const cap = captures.length > 0;
  const steps = Math.max(1, path.length - 1, cap ? captures.length : 0);
  const segStart: number[] = [];
  const segDur: number[] = [];
  let t = CROUCH;
  for (let i = 0; i < steps; i++) {
    if (i > 0 && cap) t += HOP_PAUSE;
    const dur = segDuration(diag(path[i], path[i + 1]) || (cap ? 2 : 1), cap);
    segStart.push(t);
    segDur.push(dur);
    t += dur;
  }
  const impacts = captures.map((c, k) => {
    const a = path[k];
    const d = diag(a, path[k + 1]);
    const f = d ? diag(a, c) / d : 0.5;
    return Math.round((segStart[k] ?? CROUCH) + (segDur[k] ?? HOP) * f);
  });
  return { segStart, segDur, impacts, landAt: t, total: t + LAND };
}
