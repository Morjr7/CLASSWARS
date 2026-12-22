/*
 * C6 · Hit-stop: achata o elemento, congela por `ms` e solta com overshoot (Web Animations, só transform).
 * Golpe leve 50-70ms, forte 90-120ms, nunca mais de 150ms. Não bloqueia input: só o visual espera.
 *
 *   import { hitStop } from "@/components/fx";
 *   await hitStop(pieceEl, 80);   // depois: ringAt + burstAt → shake.add(0.5) → floatNumber
 *   hitStop(el, 60, { squash: [1.1, 0.92] });
 */
import { reducedMotion } from "@/lib/motion";

export async function hitStop(
  el: HTMLElement | null | undefined,
  ms = 80,
  { squash = [1.14, 0.9] as [number, number] } = {},
): Promise<void> {
  if (!el || reducedMotion() || typeof el.animate !== "function") return;
  const hold = Math.min(150, Math.max(0, ms));
  const s = `scale(${squash[0]}, ${squash[1]})`;
  const press = el.animate([{ transform: "scale(1)" }, { transform: s }], {
    duration: 30,
    fill: "forwards",
    easing: "ease-out",
  });
  await new Promise((r) => window.setTimeout(r, 30 + hold));
  press.cancel();
  el.animate([{ transform: s }, { transform: `scale(${2 - squash[0] + 0.1}, ${2 - squash[1] - 0.06})` }, { transform: "scale(1)" }], {
    duration: 220,
    easing: "cubic-bezier(.34,1.56,.64,1)",
  });
}
