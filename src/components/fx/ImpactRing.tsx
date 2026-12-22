/*
 * C4 · Anel de impacto chapado (borda sólida que expande e some, sem blur).
 *
 *   import { ringAt, ImpactRing } from "@/components/fx";
 *   ringAt(cellEl);                          // lime (acerto bom)
 *   ringAt(cellEl, { tone: "danger" });      // dano / navio atingido
 *   <ImpactRing key={n} tone="lime" size={80} />  // dentro de um pai relative
 * Combine com burstAt e hitStop: hitStop(el) → ringAt(el) + burstAt(el) → shake.add(0.5).
 */
import { pointOf, spawn, type FxTarget } from "./layer";

export type RingTone = "lime" | "danger" | "text" | "gold";
export type RingOptions = { tone?: RingTone; size?: number; duration?: number };

const toneVar: Record<RingTone, string> = {
  lime: "var(--lime)",
  danger: "var(--danger)",
  text: "var(--text)",
  gold: "var(--gold)",
};

export function ringAt(target: FxTarget, { tone = "lime", size = 80, duration = 460 }: RingOptions = {}) {
  spawn(
    "fx-ring",
    pointOf(target),
    [
      { transform: "translate(-50%,-50%) scale(.2)", opacity: 1 },
      { transform: "translate(-50%,-50%) scale(1.6)", opacity: 0 },
    ],
    { duration, easing: "cubic-bezier(.2,.8,.2,1)" },
    (el) => {
      el.style.width = el.style.height = `${size}px`;
      el.style.borderColor = toneVar[tone];
    },
  );
}

export function ImpactRing({ tone = "lime", size = 80 }: { tone?: RingTone; size?: number }) {
  return (
    <span
      className="fx-ring-static"
      aria-hidden="true"
      style={{ width: size, height: size, margin: -size / 2, borderColor: toneVar[tone] }}
    />
  );
}
