// Decide qual som tocar comparando a visão anterior com a nova (sem mexer nos tabuleiros).
// Função pura: fácil de testar. Usada por src/components/match/useGameSounds.ts.
import type { SfxName } from "./sfx";
import { CROWN_AT as DAMAS_CROWN_AT, moveTimeline as damasTimeline } from "@/games/damas/timeline";

type Keys = "history" | "line" | "handNo" | "boneyardCount" | "rounds" | "pending" | "stake" | "lastShot" | "myShots" | "incoming" | "phase";
type Any = Partial<Record<Keys, unknown>> | null | undefined;
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const num = (v: unknown) => (typeof v === "number" ? v : 0);

export type SoundCue = { name: SfxName; delay?: number };

function chess(prev: Any, next: Any): SoundCue[] {
  const ph = arr(prev?.history);
  const nh = arr(next?.history);
  if (nh.length <= ph.length) return [];
  const last = nh[nh.length - 1] as { captured?: string; check?: boolean; promotion?: string; castle?: string };
  const out: SoundCue[] = [{ name: last.captured ? "capture" : last.promotion ? "promote" : "move" }];
  if (last.castle) out.push({ name: "move", delay: 90 });
  if (last.check) out.push({ name: "check", delay: 120 });
  return out;
}

function damas(prev: Any, next: Any): SoundCue[] {
  const ph = arr(prev?.history);
  const nh = arr(next?.history);
  if (nh.length <= ph.length) return [];
  const last = nh[nh.length - 1] as { captures?: unknown[]; path?: unknown[]; promoted?: boolean };
  const caps = arr(last.captures).map(String);
  // no ritmo da animação do tabuleiro: um "toc" por peça atingida, a peça pousando e a coroa no meio do giro
  const tl = damasTimeline(arr(last.path).map(String), caps);
  const out: SoundCue[] = [];
  if (caps.length > 0) tl.impacts.slice(0, 6).forEach((at) => out.push({ name: "capture", delay: at }));
  else out.push({ name: "move", delay: Math.max(0, tl.landAt - 40) });
  if (last.promoted) out.push({ name: "promote", delay: tl.landAt + DAMAS_CROWN_AT });
  return out;
}

function lineLen(v: Any) {
  const line = (v?.line ?? {}) as { center?: unknown; left?: unknown[]; right?: unknown[] };
  return (line.center ? 1 : 0) + arr(line.left).length + arr(line.right).length;
}
function domino(prev: Any, next: Any): SoundCue[] {
  if (num(next?.handNo) > num(prev?.handNo)) return [{ name: "domino-shuffle" }];
  const out: SoundCue[] = [];
  if (lineLen(next) > lineLen(prev)) out.push({ name: "domino" });
  if (num(next?.boneyardCount) < num(prev?.boneyardCount)) out.push({ name: "domino-draw" });
  return out;
}

function playsCount(v: Any) {
  return arr(v?.rounds).reduce<number>(
    (n, r) => n + arr((r as { plays?: unknown[] }).plays).filter(Boolean).length,
    0,
  );
}
function truco(prev: Any, next: Any): SoundCue[] {
  if (num(next?.handNo) > num(prev?.handNo)) return [{ name: "shuffle" }, { name: "deal", delay: 650 }];
  const out: SoundCue[] = [];
  const pp = prev?.pending as { value?: number } | null | undefined;
  const np = next?.pending as { value?: number } | null | undefined;
  if (np && (!pp || num(np.value) > num(pp.value))) out.push({ name: "truco" });
  else if (num(next?.stake) > num(prev?.stake) && !np) out.push({ name: "toggle" }); // aceitou
  if (playsCount(next) > playsCount(prev)) out.push({ name: "card" });
  return out;
}

function naval(prev: Any, next: Any, seat: number): SoundCue[] {
  const ls = next?.lastShot as { by?: number; result?: string } | null | undefined;
  const shots = arr(next?.myShots).length + arr(next?.incoming).length;
  const before = arr(prev?.myShots).length + arr(prev?.incoming).length;
  if (!ls || shots <= before) {
    if (prev?.phase === "setup" && next?.phase === "battle") return [{ name: "match-found" }];
    return [];
  }
  const res: SfxName = ls.result === "sunk" ? "sink" : ls.result === "hit" ? "hit" : "miss";
  void seat;
  return [{ name: "shot" }, { name: res, delay: 340 }];
}

export function decideSounds(gameId: string, prev: unknown, next: unknown, seat = 0): SoundCue[] {
  if (prev == null || next == null || prev === next) return [];
  const p = prev as Any;
  const n = next as Any;
  try {
    switch (gameId) {
      case "xadrez":
        return chess(p, n);
      case "damas":
        return damas(p, n);
      case "domino":
        return domino(p, n);
      case "truco-paulista":
      case "truco-mineiro":
        return truco(p, n);
      case "batalha-naval":
        return naval(p, n, seat);
      default:
        return [];
    }
  } catch {
    return [];
  }
}
