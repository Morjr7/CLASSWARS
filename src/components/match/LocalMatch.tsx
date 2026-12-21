import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import type { BotLevel, GameDefinition } from "@/games/types";
import { MatchScreen } from "./MatchScreen";
import { useLocalMatch } from "./useLocalMatch";
import type { PlayerInfo } from "./types";

/** Partida contra o computador, montada só com o que roda no navegador. */
export function LocalMatchView({
  definition,
  level,
  human,
  gameName,
  intro = true,
  onExit,
  backLabel,
}: {
  definition: GameDefinition;
  level: BotLevel;
  human: PlayerInfo;
  gameName: string;
  intro?: boolean;
  onExit: () => void;
  backLabel?: string;
}) {
  const { t } = useTranslation();
  const botPlayer = useMemo<PlayerInfo>(
    () => ({
      id: "bot",
      publicName: t("match.screen.computer"),
      avatarId: null,
      schoolName: null,
      rating: null,
      bot: true,
      botLevel: level,
    }),
    [t, level],
  );
  const match = useLocalMatch(definition, level, { human, botPlayer });
  return (
    <MatchScreen
      definition={definition}
      source={match}
      mode="bot"
      botLevel={level}
      gameName={gameName}
      intro={intro}
      onExit={onExit}
      backLabel={backLabel}
    />
  );
}
