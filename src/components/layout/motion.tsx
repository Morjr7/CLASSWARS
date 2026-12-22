import { burstAt } from "@/components/fx";
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ElementType,
  type ReactNode,
} from "react";

/*
 * Utilitários de movimento do ClassWars. Todos respeitam prefers-reduced-motion
 * (o CSS global desliga animações e transições nesse caso).
 *
 * - <PixelBurst />: montado uma vez no layout. Ao pressionar um botão primário
 *   (.btn.primary) ou qualquer elemento com [data-burst], solta quadradinhos que
 *   espalham a partir do dedo/cursor.
 * - <Reveal>: entrada ao rolar (sobe e aparece uma vez quando entra na tela).
 * - <SlideTabs>: abas com indicador que desliza e estica no caminho.
 * - <MotionProgress>: barra de progresso animada (xp, procurando, contagem).
 */



function reducedMotion() {
  return (
    typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  );
}

export function PixelBurst() {
  useEffect(() => {
    function onDown(event: PointerEvent) {
      if (reducedMotion()) return;
      const target = (event.target as Element | null)?.closest?.(
        ".btn, .icon-btn, .nav-item, [role='tab'], .toggle, .game-card, [data-burst]",
      ) as HTMLElement | null;
      if (!target || target.matches(":disabled, [aria-disabled='true'], [aria-busy='true']"))
        return;
      const light = target.matches(".btn.primary") || target.dataset["burst"] === "lime";
      burstAt(event, { count: light ? 12 : 7, radius: light ? 46 : 34, mono: !light });
    }
    // Inclinação (tilt) dos cartões de jogo e de ranking.
    let tilted: HTMLElement | null = null;
    function onMove(event: PointerEvent) {
      if (reducedMotion()) return;
      const card = (event.target as Element | null)?.closest?.(".game-card, .lb-card") as HTMLElement | null;
      if (tilted && tilted !== card) {
        delete tilted.dataset["tilt"];
        tilted = null;
      }
      if (!card) return;
      const box = card.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width - 0.5;
      const y = (event.clientY - box.top) / box.height - 0.5;
      card.style.setProperty("--tx", `${(x * 12).toFixed(2)}deg`);
      card.style.setProperty("--ty", `${(-y * 12).toFixed(2)}deg`);
      card.dataset["tilt"] = "";
      tilted = card;
    }
    function onLeave() {
      if (tilted) delete tilted.dataset["tilt"];
      tilted = null;
    }
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointermove", onMove, { passive: true });
    const onUp = (e: PointerEvent) => e.pointerType !== "mouse" && onLeave();
    window.addEventListener("pointerup", onUp, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, []);
  return null;
}

/** Entrada ao rolar. `delay` em ms permite escalonar itens de uma lista. */
export function Reveal({
  children,
  as: Tag = "div",
  delay = 0,
  className = "",
  style,
  ...rest
}: {
  children: ReactNode;
  as?: ElementType;
  delay?: number;
  className?: string;
  style?: CSSProperties;
  [key: string]: unknown;
}) {
  const ref = useRef<HTMLElement>(null);
  const [state, setState] = useState<"idle" | "wait" | "in">("idle");
  useEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion() || typeof IntersectionObserver === "undefined") {
      setState("in");
      return;
    }
    // Já visível ao carregar: anima direto. Fora da tela: espera entrar.
    const box = el.getBoundingClientRect();
    if (box.top < window.innerHeight * 0.92) {
      setState("in");
      return;
    }
    setState("wait");
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setState("in");
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <Tag
      ref={ref}
      className={`cw-reveal ${className}`}
      data-reveal={state}
      style={{ ...style, "--reveal-delay": `${delay}ms` } as CSSProperties}
      {...rest}
    >
      {children}
    </Tag>
  );
}

