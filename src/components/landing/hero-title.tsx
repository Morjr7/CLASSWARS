import type { CSSProperties } from "react";

/*
 * Título em letras que caem uma a uma. A palavra em `stamp` chega por último,
 * batendo como carimbo (e sacode o título). Leitores de tela leem a frase inteira.
 */
export function HeroTitle({
  words,
  stamp,
  id,
  className = "",
}: {
  words: string[];
  stamp?: number;
  id?: string;
  className?: string;
}) {
  let n = 0;
  const label = words.join(" ");
  const stampDelay = words.reduce((s, w, i) => (i === stamp ? s : s + w.length), 0) * 38 + 120;
  return (
    <h1
      id={id}
      className={`hm-title hm-split ${className}`}
      aria-label={label}
      style={{ "--sd": `${stampDelay}ms` } as CSSProperties}
    >
      <span className="hm-split-shake" aria-hidden="true">
        {words.map((w, wi) => {
          const isStamp = wi === stamp;
          const letters = [...w].map((ch, ci) => {
            const i = isStamp ? 0 : n++;
            return (
              <span
                key={ci}
                className="hm-l"
                style={{ "--i": i, "--r": `${((ci * 37) % 15) - 7}deg` } as CSSProperties}
              >
                {ch === " " ? "\u00a0" : ch}
              </span>
            );
          });
          return (
            <span key={wi}>
              <span
                className={`hm-w ${isStamp ? "hm-w-stamp" : ""}`}>
                {letters}
              </span>
              {wi < words.length - 1 ? " " : null}
            </span>
          );
        })}
      </span>
    </h1>
  );
}
