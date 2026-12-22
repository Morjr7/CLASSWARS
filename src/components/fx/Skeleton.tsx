/*
 * F2 · Skeleton chapado: faixa sólida que passa via transform (sem shimmer de degradê).
 * Com movimento reduzido vira um pulso de opacidade.
 *
 *   import { Skeleton, SkeletonList } from "@/components/fx";
 *   <Skeleton h={90} />                          // bloco
 *   <Skeleton w="60%" h={14} radius={4} />       // linha de texto
 *   <Skeleton circle h={40} />                   // avatar
 *   <SkeletonList rows={5} />                    // linhas de ranking/lista (avatar + 2 linhas)
 */
import type { CSSProperties } from "react";

export function Skeleton({
  w = "100%",
  h = 16,
  radius,
  circle = false,
  className = "",
  style,
}: {
  w?: number | string;
  h?: number | string;
  radius?: number;
  circle?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <span
      aria-hidden="true"
      className={`fx-skel ${className}`}
      style={{
        width: circle ? h : w,
        height: h,
        borderRadius: circle ? "50%" : radius,
        ...style,
      }}
    />
  );
}

export function SkeletonList({ rows = 4, label = "Carregando" }: { rows?: number; label?: string }) {
  return (
    <div className="fx-skel-list" role="status" aria-label={label}>
      {Array.from({ length: rows }, (_, i) => (
        <div className="fx-skel-row" key={i} style={{ ["--i" as string]: i }}>
          <Skeleton circle h={40} />
          <span className="fx-skel-lines">
            <Skeleton w={`${62 - (i % 3) * 12}%`} h={13} radius={4} />
            <Skeleton w={`${38 + (i % 2) * 10}%`} h={10} radius={4} />
          </span>
          <Skeleton w={48} h={20} radius={4} />
        </div>
      ))}
    </div>
  );
}
