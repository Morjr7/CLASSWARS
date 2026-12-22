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

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

function reducedMotion() {
  return (
    typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  );
}

export function PixelBurst() {
  const layer = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function onDown(event: PointerEvent) {
      if (reducedMotion() || !layer.current) return;
      const target = (event.target as Element | null)?.closest?.(
        ".btn, .icon-btn, .nav-item, [role='tab'], .toggle, .game-card, [data-burst]",
      ) as HTMLElement | null;
      if (!target || target.matches(":disabled, [aria-disabled='true'], [aria-busy='true']"))
        return;
      const light = target.matches(".btn.primary") || target.dataset["burst"] === "lime";
      const count = light ? 12 : 7;
      for (let i = 0; i < count; i++) {
        const bit = document.createElement("i");
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
        const dist = 26 + Math.random() * 30;
        const size = 3 + Math.round(Math.random() * 3);
        bit.style.cssText = `left:${event.clientX}px;top:${event.clientY}px;width:${size}px;height:${size}px;--dx:${(Math.cos(angle) * dist).toFixed(1)}px;--dy:${(Math.sin(angle) * dist).toFixed(1)}px;--r:${Math.round(Math.random() * 180)}deg;`;
        if (light) bit.dataset["lime"] = "";
        layer.current.appendChild(bit);
        window.setTimeout(() => bit.remove(), 650);
      }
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
  return <div ref={layer} className="cw-burst-layer" aria-hidden="true" />;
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

/** Abas com indicador deslizante (estica durante o movimento, como borracha). */
export function SlideTabs<T extends string>({
  options,
  value,
  onChange,
  label,
  className = "",
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  className?: string;
}) {
  const id = useId();
  const list = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ x: number; w: number } | null>(null);
  const [moving, setMoving] = useState(false);
  const first = useRef(true);
  useIsoLayoutEffect(() => {
    const el = list.current?.querySelector<HTMLElement>(`[data-value="${CSS.escape(value)}"]`);
    if (!el) return;
    setBox({ x: el.offsetLeft, w: el.offsetWidth });
    if (first.current) {
      first.current = false;
      return;
    }
    setMoving(true);
    const timer = window.setTimeout(() => setMoving(false), 260);
    return () => window.clearTimeout(timer);
  }, [value]);
  useEffect(() => {
    const onResize = () => {
      const el = list.current?.querySelector<HTMLElement>(`[data-value="${CSS.escape(value)}"]`);
      if (el) setBox({ x: el.offsetLeft, w: el.offsetWidth });
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [value]);
  function onKey(event: React.KeyboardEvent) {
    const index = options.findIndex((o) => o.value === value);
    let next = index;
    if (event.key === "ArrowRight") next = (index + 1) % options.length;
    else if (event.key === "ArrowLeft") next = (index - 1 + options.length) % options.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = options.length - 1;
    else return;
    event.preventDefault();
    const option = options[next]!;
    onChange(option.value);
    list.current?.querySelector<HTMLElement>(`[data-value="${CSS.escape(option.value)}"]`)?.focus();
  }
  return (
    <div
      ref={list}
      className={`cw-slide-tabs ${className}`}
      role="tablist"
      aria-label={label}
      onKeyDown={onKey}
    >
      {box && (
        <span
          className="cw-slide-tabs-indicator"
          data-moving={moving}
          aria-hidden="true"
          style={{ transform: `translateX(${box.x}px)`, width: box.w }}
        />
      )}
      {options.map((o) => (
        <button
          key={o.value}
          id={`${id}-${o.value}`}
          type="button"
          role="tab"
          data-value={o.value}
          aria-selected={o.value === value}
          tabIndex={o.value === value ? 0 : -1}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/**
 * Barra de progresso animada.
 * - "fill": enche até `value` (xp, temporada)
 * - "search": listras andando (procurando adversário)
 * - "countdown": esvazia em `seconds` (reconexão); fica vermelha nos últimos 25%
 */
export function MotionProgress({
  value = 0,
  max = 100,
  variant = "fill",
  seconds = 60,
  label,
}: {
  value?: number;
  max?: number;
  variant?: "fill" | "search" | "countdown";
  seconds?: number;
  label: string;
}) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    // Começa vazia e enche: o movimento mostra o ganho.
    const frame = requestAnimationFrame(() => setShown(Math.min(100, (value / max) * 100)));
    return () => cancelAnimationFrame(frame);
  }, [value, max]);
  const aria =
    variant === "search"
      ? {}
      : { "aria-valuemin": 0, "aria-valuemax": max, "aria-valuenow": value };
  return (
    <div
      role="progressbar"
      aria-label={label}
      className={`cw-progress cw-progress-${variant}`}
      style={variant === "countdown" ? ({ "--seconds": `${seconds}s` } as CSSProperties) : {}}
      {...aria}
    >
      <span
        className="cw-progress-fill"
        style={variant === "fill" ? { transform: `scaleX(${shown / 100})` } : undefined}
      />
    </div>
  );
}
