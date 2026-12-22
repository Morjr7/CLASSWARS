/*
 * A7 · Botão "segurar para confirmar": a barra enche (scaleX) em `duration` ms enquanto segura;
 * soltar antes faz voltar. Teclado: segurar Enter/Espaço. Vibra ao confirmar.
 * Para ações destrutivas/decisivas: Desistir da partida, Correr no truco, Sair da escola.
 *
 *   import { HoldToConfirm } from "@/components/fx";
 *   <HoldToConfirm label="Segure para desistir" onConfirm={resign} />
 *   <HoldToConfirm tone="lime" duration={700} label="Segure para aceitar" onConfirm={accept} />
 */
import { motion, useAnimate, useReducedMotion } from "framer-motion";
import { useRef, type ReactNode } from "react";
import { buzz } from "@/lib/motion";

export function HoldToConfirm({
  label,
  onConfirm,
  duration = 900,
  tone = "danger",
  icon,
  disabled = false,
  className = "",
}: {
  label: ReactNode;
  onConfirm: () => void;
  duration?: number;
  tone?: "danger" | "lime";
  icon?: ReactNode;
  disabled?: boolean;
  className?: string;
}) {
  const [scope, animate] = useAnimate<HTMLButtonElement>();
  const reduce = useReducedMotion();
  const holding = useRef(false);
  const done = useRef(false);

  function start() {
    if (disabled || holding.current) return;
    holding.current = true;
    done.current = false;
    scope.current?.setAttribute("data-holding", "");
    void animate(".fx-hold-fill", { scaleX: 1 }, { duration: (reduce ? duration * 0.6 : duration) / 1000, ease: "linear" }).then(
      () => {
        if (!holding.current) return;
        holding.current = false;
        done.current = true;
        scope.current?.removeAttribute("data-holding");
        buzz(20);
        onConfirm();
        void animate(".fx-hold-fill", { scaleX: 0 }, { duration: 0.25, delay: 0.25 });
      },
    );
  }
  function cancel() {
    if (!holding.current) return;
    holding.current = false;
    scope.current?.removeAttribute("data-holding");
    void animate(".fx-hold-fill", { scaleX: 0 }, { duration: 0.2, ease: "easeOut" });
  }
  return (
    <button
      ref={scope}
      type="button"
      className={`fx-hold ${className}`}
      data-tone={tone}
      disabled={disabled}
      onPointerDown={(e) => {
        if (e.button === 0) start();
      }}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if ((e.key === "Enter" || e.key === " ") && !e.repeat) {
          e.preventDefault();
          start();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === "Enter" || e.key === " ") cancel();
      }}
      onBlur={cancel}
    >
      <motion.span className="fx-hold-fill" initial={{ scaleX: 0 }} aria-hidden="true" />
      <span className="fx-hold-label">
        {icon}
        {label}
      </span>
    </button>
  );
}
