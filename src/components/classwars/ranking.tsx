import { useTranslation } from "react-i18next";
import { useSuspenseQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { Trophy, CaretUp, CaretDown, Crown } from "@phosphor-icons/react";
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
    <main className="app-main ranking-page">
      <div className="page-title ranking-intro" style={{ position: "relative" }}>
        <h1>{t("ranking.title")}</h1>
        <p>{t("ranking.subtitle")}</p>
      </div>
      <div className="ranking-filters ranking-filter-panel">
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
      <div className="pg-swap ranking-results" key={`${category}-${game}-${season}-${scope}-${demo ? 1 : 0}`}>
        {rows.length ? (
          <>
            <div className="podium podium-anim pg-podium" data-count={Math.min(3, rows.length)}>
              {rows.length > 0 && <PodiumConfetti />}
              {[1, 0, 2].map((i) => {
                const r = rows[i];
                return r ? (
                  <div
                    className={`podium-col ${i === 0 ? "first" : i === 2 ? "third" : ""}`}
                    key={r.entity_id}
                    data-own={r.entity_id === own?.entity_id ? "1" : undefined}
                  >
                    {i === 0 && (
                      <Crown size={24} weight="fill" className="pg-crown" aria-hidden="true" />
                    )}
                    {category === "student" ? (
                      <Avatar id={r.avatar_id} name={r.name ?? ""} size={52} />
                    ) : (
                      <SchoolCrest id={r.school_id ?? r.entity_id} name={r.name ?? ""} size={52} />
                    )}
                    <RankPosition value={i + 1} />
                    <span className="pg-trophy podium-trophy" aria-hidden="true">
                      <Trophy size={26} weight="fill" />
                      <b />
                      <b />
                      <b />
                    </span>
                    <Trend move={moves[r.entity_id]} />
                    <span className="podium-base" aria-hidden="true" />
                    <strong>
                      {r.name}
                      {r.entity_id === own?.entity_id && (
                        <span className="pg-you">{t("pages.you")}</span>
                      )}
                    </strong>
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
                  className="rank-row pg-row"
                  key={r.entity_id}
                  data-own={r.entity_id === own?.entity_id ? "1" : undefined}
                  style={{ ["--i" as string]: Math.min(i, 12) }}
                >
                  <span className="flex" style={{ gap: 4 }}>
                    <RankPosition value={Number(r.position)} />
                    <Trend move={moves[r.entity_id]} />
                  </span>
                  <div className="flex">
                    <Avatar id={r.avatar_id} name={r.name ?? ""} size={36} />
                    <span>
                      {r.name}
                      {r.entity_id === own?.entity_id && (
                        <span className="pg-you">{t("pages.you")}</span>
                      )}
                    </span>
                  </div>
                  <span className="points mono">{Number(r.points).toLocaleString("pt-BR")}</span>
                </div>
              ))}
            </div>
            {own && Number(own.position) > 3 && (
              <div className="own-rank pg-own-bar">
                <span className="pg-dot" aria-hidden="true" />
                <span style={{ flex: 1, minWidth: 0 }}>
                  {t("pages.yourSpot")} · {own.name}
                </span>
                <RankPosition value={Number(own.position)} />
                <span className="mono">{Number(own.points).toLocaleString("pt-BR")}</span>
              </div>
            )}
          </>
        ) : (
          <div className="card" style={{ marginTop: 30 }}>
            <Empty icon={<Trophy size={52} weight="bold" />}>{t("ranking.empty")}</Empty>
          </div>
        )}
      </div>
      {category !== "student" && (
        <p className="help" style={{ marginTop: 24 }}>
          {t("ranking.explain")}
        </p>
      )}
    </main>
  );
}

const CONFETTI = Array.from({ length: 22 }, (_, i) => ({
  x: ((i * 29) % 90) - 45,
  dx: (((i * 53) % 160) - 80) * 1.2,
  rot: 300 + ((i * 97) % 500),
  d: (i % 7) * 0.05,
  c: ["var(--gold)", "var(--lime)", "var(--text)"][i % 3],
  w: i % 4 === 0 ? 10 : 6,
}));
/** Confete que estoura em cima do 1º lugar quando o pódio sobe. */
function PodiumConfetti() {
  return (
    <span className="pg-confetti" aria-hidden="true">
      {CONFETTI.map((c, i) => (
        <i
          key={i}
          style={{
            ["--x" as string]: `${c.x}px`,
            ["--dx" as string]: `${c.dx}px`,
            ["--rot" as string]: c.rot,
            ["--d" as string]: `${c.d}s`,
            background: c.c,
            width: c.w,
          }}
        />
      ))}
    </span>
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
