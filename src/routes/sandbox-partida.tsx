// TEMPORÁRIO — apagar depois dos prints.
import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { demo } from "@/games/_demo";
import { LocalMatchView } from "@/components/match/LocalMatch";
import { LobbyGrid, LobbyHeader } from "@/components/match/Lobby";
import { GameModes } from "@/components/match/GameModes";
import { useGameDefinition } from "@/components/match/useGameDefinition";
import { isGameId } from "@/games/registry";
import type { BotLevel } from "@/games/types";

export const Route = createFileRoute("/sandbox-partida")({
  ssr: false,
  validateSearch: (s: Record<string, unknown>) => ({
    v: String(s["v"] ?? "demo"),
    jogo: String(s["jogo"] ?? "xadrez"),
    nivel: String(s["nivel"] ?? "medio") as BotLevel,
  }),
  component: Sandbox,
});
const human = {
  id: "me",
  publicName: "Lucas Martins Oliveira",
  avatarId: "avatar-03",
  schoolId: "x1",
  schoolName: "EE Prof. Ana Rosa",
  rating: 1032,
};
function Sandbox() {
  const { v, jogo, nivel } = Route.useSearch();
  const { t } = useTranslation();
  const load = useGameDefinition(isGameId(jogo) ? jogo : null);
  if (v === "lobby")
    return (
      <main className="app-main">
        <LobbyHeader />
        <LobbyGrid ratings={[{ game_id: "xadrez", rating: 1088, placement_games_left: 0 }]} />
      </main>
    );
  if (v === "modes" && isGameId(jogo))
    return <GameModes gameId={jogo} rating={1032} placementLeft={4} />;
  if (v === "game") {
    if (!load.definition) return <p>{load.status}</p>;
    return (
      <LocalMatchView
        definition={load.definition}
        level={nivel}
        human={human}
        gameName={t(`games.${jogo}`)}
        onExit={() => location.reload()}
      />
    );
  }
  return (
    <LocalMatchView
      definition={demo}
      level={nivel}
      human={human}
      gameName={t("match.demo.name")}
      onExit={() => location.reload()}
    />
  );
}
