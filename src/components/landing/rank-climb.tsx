import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

/** Ranking de exemplo: a escola do visitante sai do 5º e sobe até o topo. */
const OTHERS = [
  { name: "E.E. Vila Nova", pts: 1240 },
  { name: "Col. Horizonte", pts: 1195 },
  { name: "ETEC Ribeirão", pts: 1130 },
  { name: "E.M. Jardim Sul", pts: 1080 },
];

export function RankClimb({ active }: { active: boolean }) {
  const { t } = useTranslation();
  const [pos, setPos] = useState(4);
  const [pts, setPts] = useState(1010);
  useEffect(() => {
    if (!active) {
      setPos(4);
      setPts(1010);
      return;
    }
    const ids: number[] = [];
    [3, 2, 1, 0].forEach((p, i) => {
      ids.push(
        window.setTimeout(() => {
          setPos(p);
          setPts([1100, 1150, 1210, 1265][i]!);
        }, 350 + i * 420),
      );
    });
    return () => ids.forEach((id) => window.clearTimeout(id));
  }, [active]);

  const rows = OTHERS.map((o, i) => ({ ...o, you: false, slot: i < pos ? i : i + 1 }));
  rows.push({ name: t("home.rank.you"), pts, you: true, slot: pos });
  return (
    <div className={`hm-rank ${active ? "is-on" : ""}`}>
      <p className="hm-rank-head">
        <span>{t("home.rank.title")}</span>
        <span className="hm-tag">{t("home.example")}</span>
      </p>
      <ol className="hm-rank-list" aria-label={t("home.rank.title")}>
        {rows.map((r) => (
          <li
            key={r.name}
            className={`hm-rank-row ${r.you ? "is-you" : ""}`}
            style={{ transform: `translateY(${r.slot * 100}%)` }}
          >
            <span className="hm-rank-pos">{r.slot + 1}</span>
            <span className="hm-rank-name">{r.name}</span>
            <span className="hm-rank-pts">{r.pts}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
