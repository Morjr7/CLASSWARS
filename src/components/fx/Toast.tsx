/*
 * F1 · Toast que quica (entra com mola, sai rápido para a direita, arrastável para fechar).
 * O app usa sonner para avisos globais (já estilizado no mesmo padrão em styles.css).
 * Use este para avisos locais de uma tela/mesa ("Sua vez", "Truco pedido", "Conexão voltou").
 *
 *   import { ToastStack, useToastStack } from "@/components/fx";
 *   const toasts = useToastStack();
 *   toasts.push("Convite enviado");
 *   toasts.push("Erro de conexão", { tone: "danger", icon: <WarningCircle weight="bold" /> });
 *   <ToastStack {...toasts} />            // posição: fixa embaixo (ou placement="top")
 */
import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useRef, useState, type ReactNode } from "react";
import { ease, spring } from "@/lib/motion";

export type FxToast = { id: number; text: ReactNode; tone: "lime" | "danger" | "text"; icon?: ReactNode };

export function useToastStack({ duration = 3200, max = 3 } = {}) {
  const [toasts, setToasts] = useState<FxToast[]>([]);
  const next = useRef(1);
  const dismiss = useCallback((id: number) => setToasts((l) => l.filter((t) => t.id !== id)), []);
  const push = useCallback(
    (text: ReactNode, opts: { tone?: FxToast["tone"]; icon?: ReactNode; duration?: number } = {}) => {
      const id = next.current++;
      setToasts((l) => [...l, { id, text, tone: opts.tone ?? "lime", icon: opts.icon }].slice(-max));
      window.setTimeout(() => dismiss(id), opts.duration ?? duration);
      return id;
    },
    [dismiss, duration, max],
  );
  return { toasts, push, dismiss };
}

export function ToastStack({
  toasts,
  dismiss,
  placement = "bottom",
}: {
  toasts: FxToast[];
  dismiss: (id: number) => void;
  placement?: "top" | "bottom";
}) {
  return (
    <div className="fx-toasts" data-placement={placement} role="status" aria-live="polite">
      <AnimatePresence initial={false}>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout
            className="fx-toast"
            data-tone={t.tone}
            initial={{ y: placement === "top" ? -60 : 60, scale: 0.9, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ x: 120, opacity: 0, transition: { duration: 0.18, ease: ease.in } }}
            transition={{ ...spring.pop, damping: 18 }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.6}
            onDragEnd={(_, info) => info.offset.x > 80 && dismiss(t.id)}
            onClick={() => dismiss(t.id)}
          >
            {t.icon && <span className="fx-toast-icon">{t.icon}</span>}
            <span>{t.text}</span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
