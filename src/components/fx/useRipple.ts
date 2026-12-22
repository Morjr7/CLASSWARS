/*
 * A5 · Ripple chapado no toque (cor sólida em baixa opacidade, sem blur).
 * Para itens de lista tocáveis e botões fantasma. NÃO use na tecla 3D (.btn / KeyButton).
 *
 *   import { useRipple } from "@/components/fx";
 *   const ripple = useRipple();
 *   <button className="fx-ripple-host" onPointerDown={ripple}>…</button>
 * Ou, sem hook: qualquer elemento com [data-ripple] ganha o efeito (ligado no layout do app).
 */
import { useCallback, type PointerEvent as ReactPointerEvent } from "react";
import { reducedMotion } from "@/lib/motion";

export function rippleOn(el: HTMLElement, clientX: number, clientY: number) {
  if (reducedMotion()) return;
  const r = el.getBoundingClientRect();
  const d = Math.max(r.width, r.height) * 2;
  const s = document.createElement("span");
  s.className = "fx-ripple";
  s.setAttribute("aria-hidden", "true");
  s.style.cssText = `width:${d}px;height:${d}px;left:${clientX - r.left - d / 2}px;top:${clientY - r.top - d / 2}px`;
  el.appendChild(s);
  s.addEventListener("animationend", () => s.remove());
  window.setTimeout(() => s.remove(), 700);
}

export function useRipple() {
  return useCallback((e: ReactPointerEvent<HTMLElement>) => {
    rippleOn(e.currentTarget, e.clientX, e.clientY);
  }, []);
}
