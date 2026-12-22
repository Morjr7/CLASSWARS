/*
 * C8 · Badge de contagem que dá "pop" a cada mudança (convites, mensagens, "novo").
 *
 *   import { CountBadge } from "@/components/fx";
 *   <span className="relative"><Bell /><CountBadge count={unread} /></span>
 *   <CountBadge count={3} max={9} />   // "9+"
 */
import { AnimatePresence, motion } from "framer-motion";

export function CountBadge({ count, max = 99, className = "" }: { count: number; max?: number; className?: string }) {
  return (
    <AnimatePresence>
      {count > 0 && (
        <motion.span
          key={count}
          className={`fx-badge ${className}`}
          initial={{ scale: 0 }}
          animate={{ scale: [0, 1.35, 1] }}
          exit={{ scale: 0, transition: { duration: 0.12 } }}
          transition={{ duration: 0.36, times: [0, 0.6, 1], ease: "easeOut" }}
        >
          {count > max ? `${max}+` : count}
        </motion.span>
      )}
    </AnimatePresence>
  );
}
