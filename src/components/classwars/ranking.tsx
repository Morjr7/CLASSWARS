import { useTranslation } from "react-i18next";
import { useSuspenseQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { Trophy, CaretUp, CaretDown } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { usePlayer } from "@/hooks/use-player";
import { rankingOptions, adminOptions, gameIds } from "@/lib/classwars-data";
import { Avatar, SchoolCrest } from "@/components/brand/brand";
import { Tabs, Empty, RankPosition, ScoreNumber, RatingDelta, Toggle } from "./ui";
const route = getRouteApi("/_authenticated/ranking");
export function Ranking() {
  const { t } = useTranslation();
  const p = usePlayer();
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const category = search.category ?? "student",
    game = search.game ?? "geral",
    season = search.season ?? "week",
    scope = search.scope ?? "city";
  const data = useSuspenseQuery(rankingOptions(category, game, season, scope)).data;
  const admin = useSuspenseQuery(adminOptions(p.id)).data;
  const demo = admin && search.demo === "true";
  const rows = demo
    ? Array.from({ length: 5 }, (_, i) => ({
        entity_id: `demo-${i}`,
        name:
          category === "student" ? t(`ranking.demoNames.${i}`) : t(`landing.demoSchools.${i % 3}`),
        school_id: `demo-school-${i}`,
        avatar_id: `avatar-0${i + 1}`,
        points: 128 - i * 18,
        position: i + 1,
      }))
    : data;
  function update(key: "category" | "game" | "season" | "scope" | "demo", value: string) {
    void navigate({ to: ".", search: (prev) => ({ ...prev, [key]: value }) });
  }
  const own = rows.find(
    (r) =>
      r.entity_id === (category === "student" ? p.id : category === "school" ? p.school_id : ""),
  );
  const moves = usePositionMoves(`${category}-${game}-${season}-${scope}`, rows);
  return (
    <main className="app-main">
      <div className="page-title" style={{ position: "relative" }}>
        <h1>{t("ranking.title")}</h1>
        <p>{t("ranking.subtitle")}</p>
      </div>
      <div className="ranking-filters">
        <Tabs
          highlight
          value={category}
          onChange={(v) => update("category", v)}
          label={t("nav.ranking")}
          options={["student", "class", "school", "city"].map((v) => ({
            value: v,
            label: t(`ranking.categories.${v}`),
          }))}
        />
        <Tabs
          value={game}
          onChange={(v) => update("game", v)}
          label={t("nav.play")}
          options={["geral", ...gameIds].map((v) => ({
            value: v,
            label: v === "geral" ? t("common.general") : t(`games.${v}`),
          }))}
        />
        <Tabs
          value={season}
          onChange={(v) => update("season", v)}
          label={t("common.season")}
          options={["day", "week", "month", "bimester", "semester", "year"].map((v) => ({
            value: v,
            label: t(`ranking.seasons.${v}`),
          }))}
        />
        {["student", "class"].includes(category) && (
          <Tabs
            value={scope}
            onChange={(v) => update("scope", v)}
            label={t("common.city")}
            options={["class", "school", "city", "brasil"].map((v) => ({
              value: v,
              label: t(`ranking.scopes.${v}`),
            }))}
          />
        )}
        {admin && (
          <div className="flex">
            <Toggle
              checked={!!demo}
              label={t("ranking.demo")}
              onChange={(v) => update("demo", String(v))}
            />
            <span className="help">{t("ranking.demo")}</span>
          </div>
        )}
      </div>
      {demo && (
        <div className="notice" style={{ marginTop: 20 }}>
          {t("common.example")}
        </div>
      )}
      {rows.length ? (
        <>
          <div className="podium podium-anim" data-count={Math.min(3, rows.length)}>
            {[1, 0, 2].map((i) => {
              const r = rows[i];
              return r ? (
                <div
                  className={`podium-col ${i === 0 ? "first" : i === 2 ? "third" : ""}`}
                  key={r.entity_id}
                >
                  {category === "student" ? (
                    <Avatar id={r.avatar_id} name={r.name ?? ""} size={52} />
                  ) : (
                    <SchoolCrest id={r.school_id ?? r.entity_id} name={r.name ?? ""} size={52} />
                  )}
                  <RankPosition value={i + 1} />
                  <Trophy size={26} weight="fill" className="podium-trophy" aria-hidden="true" />
                  <Trend move={moves[r.entity_id]} />
                  <span className="podium-base" aria-hidden="true" />
                  <strong>{r.name}</strong>
                  <span className="mono">
                    {Number(r.points).toLocaleString("pt-BR")}{" "}
                    <span className="label">{t("common.points")}</span>
                  </span>
                </div>
              ) : null;
            })}
          </div>
          <div className="rank-table">
            <div className="rank-header label">
              <span>{t("ranking.position")}</span>
              <span>{t("ranking.player")}</span>
              <span>{t("ranking.points")}</span>
            </div>
            {rows.slice(3).map((r, i) => (
              <div
                className="rank-row"
                key={r.entity_id}
                style={{ animationDelay: `${Math.min(i, 12) * 40}ms` }}
              >
                <span className="flex" style={{ gap: 4 }}>
                  <RankPosition value={Number(r.position)} />
                  <Trend move={moves[r.entity_id]} />
                </span>
                <div className="flex">
                  <Avatar id={r.avatar_id} name={r.name ?? ""} size={36} />
                  <span>{r.name}</span>
                </div>
                <span className="points mono">{Number(r.points).toLocaleString("pt-BR")}</span>
              </div>
            ))}
          </div>
          {own && Number(own.position) > 3 && (
            <div className="own-rank between">
              <span>
                {t("ranking.yours")} · {own.name}
              </span>
              <span className="mono">
                {own.position} · {own.points}
              </span>
            </div>
          )}
        </>
      ) : (
        <div className="card" style={{ marginTop: 30 }}>
          <Empty icon={<Trophy size={52} weight="bold" />}>{t("ranking.empty")}</Empty>
        </div>
      )}
      {category !== "student" && (
        <p className="help" style={{ marginTop: 24 }}>
          {t("ranking.explain")}
        </p>
      )}
    </main>
  );
}

/** Guarda a última posição vista no aparelho e compara: subiu, desceu ou igual. */
function usePositionMoves(key: string, rows: { entity_id: string; position: unknown }[]) {
  const [moves, setMoves] = useState<Record<string, number>>({});
  const sig = rows.map((r) => `${r.entity_id}:${String(r.position)}`).join("|");
  useEffect(() => {
    if (!rows.length) return;
    const storeKey = `cw-rank-${key}`;
    let before: Record<string, number> = {};
    try {
      before = JSON.parse(localStorage.getItem(storeKey) ?? "{}") as Record<string, number>;
    } catch {
      before = {};
    }
    const now: Record<string, number> = {};
    const diff: Record<string, number> = {};
    for (const r of rows) {
      const pos = Number(r.position);
      now[r.entity_id] = pos;
      const old = before[r.entity_id];
      if (old !== undefined) diff[r.entity_id] = old - pos;
    }
    setMoves(diff);
    try {
      localStorage.setItem(storeKey, JSON.stringify(now));
    } catch {
      /* sem armazenamento */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, sig]);
  return moves;
}
function Trend({ move }: { move?: number | undefined }) {
  const { t } = useTranslation();
  if (!move)
    return (
      <span className="trend same" aria-label={t("design.same")}>
        –
      </span>
    );
  return move > 0 ? (
    <span className="trend up" aria-label={t("design.up", { count: move })}>
      <CaretUp size={12} weight="fill" />
      {move}
    </span>
  ) : (
    <span className="trend down" aria-label={t("design.down", { count: -move })}>
      <CaretDown size={12} weight="fill" />
      {-move}
    </span>
  );
}
