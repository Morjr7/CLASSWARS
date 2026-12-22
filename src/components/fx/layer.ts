/*
 * Camada fixa compartilhada pelos efeitos imperativos (burstAt, ringAt, floatNumber).
 * Fica direto no <body>, fora de qualquer transform (o shake do tabuleiro não a desloca).
 *
 *   import { fxLayer, pointOf } from "@/components/fx";
 *   const p = pointOf(eventOuElemento); // centro do elemento ou ponto do ponteiro
 */
import { reducedMotion } from "@/lib/motion";

export type FxPoint = { x: number; y: number };
export type FxTarget = FxPoint | Element | { clientX: number; clientY: number };

let layer: HTMLDivElement | null = null;

export function fxLayer(): HTMLDivElement | null {
  if (typeof document === "undefined") return null;
  if (layer && document.body.contains(layer)) return layer;
  layer = document.createElement("div");
  layer.className = "fx-layer";
  layer.setAttribute("aria-hidden", "true");
  document.body.appendChild(layer);
  return layer;
}

/** Converte elemento, evento de ponteiro ou ponto em coordenadas da tela. */
export function pointOf(target: FxTarget): FxPoint {
  if (typeof Element !== "undefined" && target instanceof Element) {
    const r = target.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }
  if ("clientX" in target) return { x: target.clientX, y: target.clientY };
  return target as FxPoint;
}

/** Cria um nó na camada e remove sozinho quando a animação termina. */
export function spawn(
  className: string,
  at: FxPoint,
  keyframes: Keyframe[],
  options: KeyframeAnimationOptions,
  setup?: (el: HTMLElement) => void,
): Animation | null {
  if (reducedMotion()) return null;
  const host = fxLayer();
  if (!host) return null;
  const el = document.createElement("i");
  el.className = className;
  el.style.left = `${at.x}px`;
  el.style.top = `${at.y}px`;
  setup?.(el);
  host.appendChild(el);
  if (typeof el.animate !== "function") {
    window.setTimeout(() => el.remove(), Number(options.duration ?? 600));
    return null;
  }
  const anim = el.animate(keyframes, { fill: "forwards", ...options });
  anim.onfinish = () => el.remove();
  anim.oncancel = () => el.remove();
  return anim;
}
