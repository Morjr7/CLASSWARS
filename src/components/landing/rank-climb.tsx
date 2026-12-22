import { useEffect, useState, type CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import { useCountUp } from "./fx";

/**
 * Ranking de exemplo: a escola do visitante sai do 5º e sobe até o topo, com os
 * pontos contando como placar e um "+pts" saltando a cada ultrapassagem.
 */
const OTHERS = [
  { name: "E.E. Vila Nova", pts: 1240 },
  { name: "Col. Horizonte", pts: 1195 },
  { name: "ETEC Ribeirão", pts: 1130 },
  { name: "E.M. Jardim Sul", pts: 1080 },
];
const STEPS = [1100, 1150, 1210, 1265];

function Pts({ value }: { value: number }) {
  const v = useCountUp(value, 520);
  return <span className="hm-rank-pts">{v}</span>;
}

export function RankClimb({ active }: { active: boolean }) {
  const { t } = useTranslation();
  const [pos, setPos] = useState(4);
  const [pts, setPts] = useState(1010);
  const [gain, setGain] = useState<{ n: number; k: number } | null>(null);
  useEffect(() => {
    if (!active) {
      setPos(4);
      setPts(1010);
      setGain(null);
      return;
    }
    const ids: number[] = [];
    let prev = 1010;
    [3, 2, 1, 0].forEach((p, i) => {
      ids.push(
        window.setTimeout(
          () => {
            const v = STEPS[i]!;
            setPos(p);
            setPts(v);
            setGain({ n: v - prev, k: i });
            prev = v;
          },
          700 + i * 520,
        ),
      );
    });
    return () => ids.forEach((id) => window.clearTimeout(id));
  }, [active]);

  const rows = OTHERS.map((o, i) => ({ ...o, you: false, slot: i < pos ? i : i + 1 }));
  rows.push({ name: t("home.rank.you"), pts, you: true, slot: pos });
  return (
    <div className={`hm-rank ${active ? "is-on" : ""} ${active && pos === 0 ? "is-top" : ""}`}>
      <p className="hm-rank-head">
        <span>{t("home.rank.title")}</span>
        <span className="hm-tag">{t("home.example")}</span>
      </p>
      <ol className="hm-rank-list" aria-label={t("home.rank.title")}>
        {rows.map((r, i) => (
          <li
            key={r.name}
            className={`hm-rank-row ${r.you ? "is-you" : ""}`}
            style={{ transform: `translateY(${r.slot * 100}%)`, "--ri": i } as CSSProperties}
          >
            <span className="hm-rank-in">
              <span className="hm-rank-pos" key={`${r.name}-${r.slot}`}>
                {r.slot + 1}
              </span>
              <span className="hm-rank-name">
                {r.name}
                {r.you && active && pos === 0 && (
                  <span className="hm-rank-crown" aria-hidden="true">
                    <svg viewBox="0 0 24 16">
                      <path d="M2 14 L4 3 L9 9 L12 1 L15 9 L20 3 L22 14 Z" />
                    </svg>
                  </span>
                )}
              </span>
              <Pts value={r.pts} />
              {r.you && gain && (
                <span className="hm-rank-gain" key={gain.k} aria-hidden="true">
                  +{gain.n}
                </span>
              )}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
