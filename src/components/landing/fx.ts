import { useEffect, useRef, useState } from "react";

/*
 * Utilitários de animação só da página pública. Tudo anima com transform/opacity
 * e para quando o visitante pede menos movimento (prefers-reduced-motion).
 */

export function prefersReduced() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true
  );
}

/**
 * Marca o elemento quando ele entra na tela (uma vez). `armed` só fica true depois
 * que o JS rodou e o elemento ainda não apareceu: é quando dá para escondê-lo
 * esperando a entrada (sem JS, nada fica escondido).
 */
export function useInView<T extends Element>(margin = "0px 0px -12% 0px") {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
    const el = ref.current;
    if (!el || prefersReduced() || typeof IntersectionObserver === "undefined") {
      setSeen(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setSeen(true);
          io.disconnect();
        }
      },
      { rootMargin: margin },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [margin]);
  return [ref, seen, mounted && !seen] as const;
}

/** Número que "rola" até o valor novo (placar de ginásio). */
export function useCountUp(value: number, ms = 650) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    if (prefersReduced()) {
      setShown(value);
      from.current = value;
      return;
    }
    const start = performance.now();
    const a = from.current;
    let raf = 0;
    const step = (now: number) => {
      const k = Math.min(1, (now - start) / ms);
      const e = 1 - Math.pow(1 - k, 3);
      const v = Math.round(a + (value - a) * e);
      setShown(v);
      from.current = v;
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, ms]);
  return shown;
}

const BITS = ["#c8f135", "#ffffff", "#0a0a0a", "#c8f135", "#8f8f88"];

/**
 * Explosão de confete dentro de `host` (precisa ser position: relative).
 * Cada pedaço é um <i> com variáveis CSS; a animação está em home.css (.hm-confetti).
 */
export function confettiBurst(host: HTMLElement | null, count = 46) {
  if (!host || prefersReduced()) return;
  const layer = document.createElement("div");
  layer.className = "hm-confetti";
  layer.setAttribute("aria-hidden", "true");
  for (let i = 0; i < count; i++) {
    const bit = document.createElement("i");
    const ang = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.5;
    const dist = 90 + Math.random() * 170;
    const w = 5 + Math.round(Math.random() * 6);
    const h = Math.random() < 0.4 ? w : Math.round(w * 0.45);
    bit.style.cssText = [
      `width:${w}px`,
      `height:${h}px`,
      `background:${BITS[i % BITS.length]}`,
      `--dx:${(Math.cos(ang) * dist).toFixed(0)}px`,
      `--dy:${(Math.sin(ang) * dist).toFixed(0)}px`,
      `--fall:${(120 + Math.random() * 160).toFixed(0)}px`,
      `--r:${Math.round((Math.random() - 0.5) * 1080)}deg`,
      `--d:${(Math.random() * 120).toFixed(0)}ms`,
      `--t:${(1100 + Math.random() * 700).toFixed(0)}ms`,
    ].join(";");
    layer.appendChild(bit);
  }
  host.appendChild(layer);
  window.setTimeout(() => layer.remove(), 2200);
}
