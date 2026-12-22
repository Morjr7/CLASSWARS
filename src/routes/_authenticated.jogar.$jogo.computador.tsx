import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { GameController } from "@phosphor-icons/react";
import { usePlayer } from "@/hooks/use-player";
import { ratingsOptions, schoolOptions } from "@/lib/classwars-data";
import { meta } from "@/lib/i18n";
import { Empty, Loading } from "@/components/classwars/ui";
import { isGameId } from "@/games/registry";
import type { BotLevel } from "@/games/types";
import { LocalMatchView } from "@/components/match/LocalMatch";
import { useGameDefinition } from "@/components/match/useGameDefinition";
import type { PlayerInfo } from "@/components/match/types";

const LEVELS: BotLevel[] = ["facil", "medio", "dificil"];

export const Route = createFileRoute("/_authenticated/jogar/$jogo/computador")({
  head: () => meta("Treino contra o computador"),
  validateSearch: (s: Record<string, unknown>): { nivel: BotLevel } => ({
    nivel: LEVELS.includes(s["nivel"] as BotLevel) ? (s["nivel"] as BotLevel) : "medio",
  }),
  component: ComputerMatchPage,
});

function ComputerMatchPage() {
  const { jogo } = Route.useParams();
  const { nivel } = Route.useSearch();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const p = usePlayer();
  const school = useSuspenseQuery(schoolOptions(p.school_id)).data;
  const ratings = useSuspenseQuery(ratingsOptions(p.id)).data;
  const load = useGameDefinition(isGameId(jogo) ? jogo : null);
  const human = useMemo<PlayerInfo>(
    () => ({
      id: p.id,
      publicName: p.public_name ?? "",
      avatarId: p.avatar_id,
      schoolId: p.school_id,
      schoolName: school?.short_name ?? school?.name ?? null,
      rating: ratings.find((r) => r.game_id === jogo)?.rating ?? null,
    }),
    [p, school, ratings, jogo],
  );
  if (load.status === "loading") return <Loading />;
  if (!load.definition)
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
          {t("match.modes.notReady")}
        </Empty>
      </main>
    );
  return (
    <LocalMatchView
      key={`${jogo}-${nivel}`}
      definition={load.definition}
      level={nivel}
      human={human}
      gameName={t(`games.${jogo}`)}
      onExit={() => void navigate({ to: "/jogar/$jogo", params: { jogo } })}
      backLabel={t("match.result.newLevel")}
    />
  );
}
