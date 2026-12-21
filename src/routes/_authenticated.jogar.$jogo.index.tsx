import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { GameController } from "@phosphor-icons/react";
import { usePlayer } from "@/hooks/use-player";
import { ratingsOptions } from "@/lib/classwars-data";
import { meta } from "@/lib/i18n";
import { Empty } from "@/components/classwars/ui";
import { isGameId } from "@/games/registry";
import { GameModes } from "@/components/match/GameModes";

export const Route = createFileRoute("/_authenticated/jogar/$jogo/")({
  head: () => meta("Seu próximo jogo"),
  component: GamePage,
});

function GamePage() {
  const { jogo } = Route.useParams();
  const { t } = useTranslation();
  const p = usePlayer();
  const ratings = useSuspenseQuery(ratingsOptions(p.id)).data;
  if (!isGameId(jogo))
    return (
      <main className="app-main">
        <Empty
          icon={<GameController size={44} />}
          action={
            <Link className="btn" to="/jogar">
              {t("nav.play")}
            </Link>
          }
        >
          {t("match.modes.unknown")}
        </Empty>
      </main>
    );
  const r = ratings.find((x) => x.game_id === jogo);
  return (
    <GameModes
      gameId={jogo}
      rating={r?.rating ?? null}
      placementLeft={r?.placement_games_left ?? null}
    />
  );
}
