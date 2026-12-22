/*
 * B1 · Abas com sublinhado deslizante (layoutId; a mola estica o indicador no caminho).
 * B2 · Segmented: pílula lime que salta entre opções (dificuldade, modo).
 *
 *   import { UnderlineTabs, Segmented } from "@/components/fx";
 *   <UnderlineTabs label="Ranking" value={tab} onChange={setTab}
 *     options={[{ value: "escola", label: "Escola" }, { value: "turma", label: "Turma" }]} />
 *   <Segmented label="Dificuldade" value={level} onChange={setLevel}
 *     options={[{ value: "easy", label: "Fácil" }, { value: "medium", label: "Médio" }, { value: "hard", label: "Difícil" }]} />
 * Teclado: setas, Home e End. Ambos são role="tablist"/"radiogroup" acessíveis.
 */
import { LayoutGroup, motion } from "framer-motion";
import { useId, useRef, type KeyboardEvent, type ReactNode } from "react";
import { spring } from "@/lib/motion";

export type TabOption<T extends string> = { value: T; label: ReactNode; icon?: ReactNode };

function useArrows<T extends string>(options: TabOption<T>[], value: T, onChange: (v: T) => void) {
  const root = useRef<HTMLDivElement>(null);
  function onKeyDown(e: KeyboardEvent) {
    const i = options.findIndex((o) => o.value === value);
    let n = i;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") n = (i + 1) % options.length;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") n = (i - 1 + options.length) % options.length;
    else if (e.key === "Home") n = 0;
    else if (e.key === "End") n = options.length - 1;
    else return;
    e.preventDefault();
    const next = options[n]!;
    onChange(next.value);
    root.current?.querySelectorAll<HTMLElement>("[data-opt]")[n]?.focus();
  }
  return { root, onKeyDown };
}

export function UnderlineTabs<T extends string>({
  options,
  value,
  onChange,
  label,
  className = "",
}: {
  options: TabOption<T>[];
  value: T;
  onChange: (v: T) => void;
  label: string;
  className?: string;
}) {
  const id = useId();
  const { root, onKeyDown } = useArrows(options, value, onChange);
  return (
    <LayoutGroup id={id}>
      <div ref={root} role="tablist" aria-label={label} className={`fx-utabs ${className}`} onKeyDown={onKeyDown}>
        {options.map((o) => {
          const on = o.value === value;
          return (
            <button
              key={o.value}
              type="button"
              role="tab"
              data-opt
              aria-selected={on}
              tabIndex={on ? 0 : -1}
              onClick={() => onChange(o.value)}
            >
              {o.icon}
              <span>{o.label}</span>
              {on && <motion.span className="fx-utabs-bar" layoutId="bar" transition={{ ...spring.layout, damping: 30 }} />}
            </button>
          );
        })}
      </div>
    </LayoutGroup>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
  className = "",
}: {
  options: TabOption<T>[];
  value: T;
  onChange: (v: T) => void;
  label: string;
  className?: string;
}) {
  const id = useId();
  const { root, onKeyDown } = useArrows(options, value, onChange);
  return (
    <LayoutGroup id={id}>
      <div
        ref={root}
        role="radiogroup"
        aria-label={label}
        className={`fx-seg ${className}`}
        style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
        onKeyDown={onKeyDown}
      >
        {options.map((o) => {
          const on = o.value === value;
          return (
            <button
              key={o.value}
              type="button"
              role="radio"
              data-opt
              aria-checked={on}
              tabIndex={on ? 0 : -1}
              onClick={() => onChange(o.value)}
            >
              {on && <motion.span className="fx-seg-pill" layoutId="pill" transition={{ type: "spring", stiffness: 500, damping: 34 }} />}
              {o.icon}
              <span>{o.label}</span>
            </button>
          );
        })}
      </div>
    </LayoutGroup>
  );
}
