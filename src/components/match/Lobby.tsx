import "./match.css";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { ArrowRight } from "@phosphor-icons/react";
import { GAME_IDS, type GameId } from "@/games/types";
import { hasGame, preloadGame } from "@/games/registry";
import { GAME_META, GameArt, LuckMeter } from "./GameArt";

export interface LobbyRating {
  game_id: string | null;
  rating: number | null;
  placement_games_left?: number | null | undefined;
}

/** Saguão: as 6 fichas de jogo. */
export function LobbyGrid({ ratings = [] }: { ratings?: LobbyRating[] }) {
  const { t } = useTranslation();
  const luckLevels = t("match.lobby.luckLevels", { returnObjects: true }) as string[];
  return (
    <div className="lb-grid">
      {GAME_IDS.map((id: GameId, i) => {
        const r = ratings.find((x) => x.game_id === id);
        const left = r?.placement_games_left ?? 10;
        const luck = GAME_META[id].luck;
        const ready = hasGame(id);
        const name = t(`games.${id}`);
        return (
          <Link
            key={id}
            to="/jogar/$jogo"
            params={{ jogo: id }}
            className="lb-card"
            style={{ ["--i" as string]: i }}
            aria-label={t("match.lobby.open", { game: name })}
            onMouseEnter={() => preloadGame(id)}
            onFocus={() => preloadGame(id)}
          >
            <span className="lb-num">
              {t("match.lobby.number", { n: String(i + 1).padStart(2, "0") })}
            </span>
            {!ready && <span className="lb-soon">{t("match.lobby.soon")}</span>}
            <GameArt game={id} />
            <h3>{name}</h3>
            <dl className="lb-stats">
              <div>
                <dt>{t("match.lobby.time")}</dt>
                <dd>{t(`match.clockLabels.${id}`)}</dd>
              </div>
              <div>
                <dt>{t("match.lobby.luck")}</dt>
                <dd title={luckLevels[luck]}>
                  <LuckMeter value={luck} />
                  <span className="sr-only">{luckLevels[luck]}</span>
                </dd>
              </div>
              <div className="lb-rating">
                <dt>
                  {left > 0
                    ? t("match.lobby.placement", { count: 10 - left })
                    : t("match.lobby.rating")}
                </dt>
                <dd>
                  <strong>{r?.rating ?? 1000}</strong>
                </dd>
              </div>
            </dl>
            <span className="lb-go" aria-hidden="true">
              <ArrowRight size={16} weight="bold" />
            </span>
          </Link>
        );
      })}
    </div>
  );
}

export function LobbyHeader() {
  const { t } = useTranslation();
  return (
    <div className="lb-head">
      <div>
        <p className="label" style={{ marginBottom: 10 }}>
          {t("match.lobby.kicker")}
        </p>
        <h1 className="lb-title">{t("match.lobby.title")}</h1>
        <p className="muted" style={{ marginTop: 18 }}>
          {t("match.lobby.subtitle")}
        </p>
      </div>
    </div>
  );
}
