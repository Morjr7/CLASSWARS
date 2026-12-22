/*
 * B3 · Cortina diagonal (faixa lime + faixa preta com borda lime, inclinadas -12°).
 * Só para entrar/sair de partida e abrir resultado; navegação comum usa a entrada de página padrão.
 * A troca de tela acontece quando a faixa preta cobre tudo (~45% do tempo). Movimento reduzido: fade preto 150ms.
 *
 *   import { diagonalWipe, useWipeNavigate } from "@/components/fx";
 *   const wipeTo = useWipeNavigate();
 *   wipeTo({ to: "/partida/$id", params: { id } });
 *   await diagonalWipe(() => setScreen("result"));       // qualquer troca de estado
 */
import { useNavigate, type NavigateOptions } from "@tanstack/react-router";
import { useCallback } from "react";
import { reducedMotion } from "@/lib/motion";

let running = false;

export function diagonalWipe(onCovered?: () => unknown, { duration = 760 } = {}): Promise<void> {
  if (typeof document === "undefined") {
    void onCovered?.();
    return Promise.resolve();
  }
  if (running) {
    void onCovered?.();
    return Promise.resolve();
  }
  running = true;
  const root = document.createElement("div");
  root.className = "fx-wipe";
  root.setAttribute("aria-hidden", "true");
  document.body.appendChild(root);
  const finish = () => {
    root.remove();
    running = false;
  };

  if (reducedMotion() || typeof root.animate !== "function") {
    root.dataset["fade"] = "";
    const fade = root.animate?.([{ opacity: 0 }, { opacity: 1, offset: 0.5 }, { opacity: 0 }], { duration: 300 });
    return new Promise((resolve) => {
      window.setTimeout(() => void onCovered?.(), 150);
      window.setTimeout(() => {
        fade?.cancel();
        finish();
        resolve();
      }, 300);
    });
  }

  const lime = document.createElement("i");
  const ink = document.createElement("i");
  lime.className = "fx-wipe-lime";
  ink.className = "fx-wipe-ink";
  root.append(lime, ink);
  const frames: Keyframe[] = [
    { transform: "translateX(-135%) skewX(-12deg)" },
    { transform: "translateX(0%) skewX(-12deg)", offset: 0.45 },
    { transform: "translateX(0%) skewX(-12deg)", offset: 0.55 },
    { transform: "translateX(135%) skewX(-12deg)" },
  ];
  const easing = "cubic-bezier(.65,0,.35,1)";
  lime.animate(frames, { duration, easing, fill: "both" });
  const last = ink.animate(frames, { duration, easing, delay: 60, fill: "both" });
  window.setTimeout(() => void onCovered?.(), 60 + duration * 0.47);
  return new Promise((resolve) => {
    last.onfinish = () => {
      finish();
      resolve();
    };
    last.oncancel = last.onfinish;
  });
}

/** navigate() que passa pela cortina. Aceita as mesmas opções do useNavigate do TanStack Router. */
export function useWipeNavigate() {
  const navigate = useNavigate();
  return useCallback(
    (options: NavigateOptions) => diagonalWipe(() => navigate(options as never)),
    [navigate],
  );
}
