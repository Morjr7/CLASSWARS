/*
 * A1 · Tecla 3D: a "sombra" é um elemento sólido atrás (borda), só a face se move (transform).
 * Variantes: lime (padrão), dark, danger. `breathe` liga o A2 (um único CTA por tela).
 * Para botões comuns do app, a classe .btn já tem o mesmo comportamento em CSS.
 *
 *   import { KeyButton } from "@/components/fx";
 *   <KeyButton onClick={play} breathe>Jogar agora</KeyButton>
 *   <KeyButton variant="dark" size="sm" icon={<ArrowRight weight="bold" />}>Ver ranking</KeyButton>
 *   <KeyButton launch onClick={start}>Iniciar partida</KeyButton> // antecipação antes do clique (A3)
 */
import { forwardRef, useRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { reducedMotion } from "@/lib/motion";

export type KeyButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "lime" | "dark" | "danger";
  size?: "sm" | "md" | "lg";
  breathe?: boolean;
  /** antecipação (recua e estoura) antes de chamar onClick; o clique é processado na hora */
  launch?: boolean;
  icon?: ReactNode;
  busy?: boolean;
};

export const KeyButton = forwardRef<HTMLButtonElement, KeyButtonProps>(function KeyButton(
  { variant = "lime", size = "md", breathe = false, launch = false, icon, busy = false, children, className = "", onClick, ...rest },
  ref,
) {
  const face = useRef<HTMLSpanElement>(null);
  return (
    <button
      ref={ref}
      type="button"
      {...rest}
      aria-busy={busy || undefined}
      className={`fx-key ${breathe ? "fx-breathe" : ""} ${className}`}
      data-variant={variant}
      data-size={size}
      onClick={(e) => {
        if (launch && face.current && !reducedMotion() && typeof face.current.animate === "function") {
          const up = parseFloat(getComputedStyle(face.current).getPropertyValue("--key-up")) || -5;
          face.current.animate(
            [
              { transform: `translateY(${up}px) scale(1)` },
              { transform: "translateY(0px) scale(.94)", offset: 0.25 },
              { transform: `translateY(${up - 4}px) scale(1.06)`, offset: 0.6 },
              { transform: `translateY(${up}px) scale(1)` },
            ],
            { duration: 380, easing: "cubic-bezier(.3,.7,.4,1)" },
          );
        }
        onClick?.(e);
      }}
    >
      <span className="fx-key-edge" aria-hidden="true" />
      <span className="fx-key-face" ref={face}>
        {children}
        {icon && <span className="fx-key-icon">{icon}</span>}
      </span>
    </button>
  );
});
