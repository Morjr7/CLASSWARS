/*
 * B5 · Cascata: itens entram em sequência (40ms cada, teto de 8; os seguintes entram juntos).
 *
 * CSS (sem JS): <ul className="fx-stagger">…</ul>   (os filhos diretos entram em cascata)
 * framer-motion:
 *   import { Stagger, StaggerItem } from "@/components/fx";
 *   <Stagger as="ul">{rows.map((r) => <StaggerItem as="li" key={r.id}>…</StaggerItem>)}</Stagger>
 */
import { motion, type Variants } from "framer-motion";
import type { ReactNode } from "react";

export const staggerList: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.04, delayChildren: 0.05 } },
};
export const staggerItem: Variants = {
  hidden: { opacity: 0, y: 14, scale: 0.98 },
  show: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 420, damping: 30 } },
};

type Tag = "div" | "ul" | "ol" | "li" | "section";

export function Stagger({ as = "div", children, className = "" }: { as?: Tag; children: ReactNode; className?: string }) {
  const M = motion[as] as typeof motion.div;
  return (
    <M className={className} variants={staggerList} initial="hidden" animate="show">
      {children}
    </M>
  );
}

export function StaggerItem({ as = "div", children, className = "" }: { as?: Tag; children: ReactNode; className?: string }) {
  const M = motion[as] as typeof motion.div;
  return (
    <M className={className} variants={staggerItem}>
      {children}
    </M>
  );
}
