import "./match.css";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Copy, Fingerprint, Flag, SignOut, WifiSlash } from "@phosphor-icons/react";
import { toast } from "sonner";
import { GameIcon } from "@/components/brand/brand";
import { Sheet } from "@/components/classwars/ui";
import { formatClock } from "@/games/clock";
import type { BotLevel, GameDefinition, Seat } from "@/games/types";
import type { MatchMode, MatchSource } from "./types";
import { PlayerStrip, shortName } from "./PlayerStrip";
import { VersusIntro } from "./VersusIntro";
import { ResultPanel } from "./ResultPanel";
import { useGameSounds } from "./useGameSounds";
import { SoundToggle } from "@/components/classwars/sound-toggle";

export const RECONNECT_MS = 60_000;
/** Jogos com sorteio (cartas, peças, frota) que podem ser verificados no fim. */
const LUCK_GAMES: string[] = ["domino", "batalha-naval", "truco-paulista", "truco-mineiro"];
/** Jogos de sorte sem nível de robô (o dono pediu): só "Computador". */
export const NO_LEVEL_GAMES: string[] = ["domino", "truco-paulista", "truco-mineiro"];

export interface MatchScreenProps {
  definition: GameDefinition;
  source: MatchSource;
  mode: MatchMode;
  /** Nome do jogo já traduzido */
  gameName: string;
  botLevel?: BotLevel | undefined;
  /** Mostrar a entrada VS + 3-2-1 (desligue nos testes) */
  intro?: boolean | undefined;
  onExit: () => void;
  backLabel?: string | undefined;
}

/** Tela de partida genérica: serve aos 6 jogos, local (computador) ou online. */
export function MatchScreen({
  definition,
  source,
  mode,
  gameName,
  botLevel,
  intro = true,
  onExit,
  backLabel,
}: MatchScreenProps) {
  const { t } = useTranslation();
  const seat = source.seat;
  const other = (1 - seat) as Seat;
  const me = source.players?.[seat] ?? null;
  const opp = source.players?.[other] ?? null;
  const oppName = opp
    ? opp.bot
      ? t("match.screen.computer")
      : shortName(opp.publicName)
    : t("match.screen.computer");
  const hideLevel = NO_LEVEL_GAMES.includes(definition.id);
  const modeLabel = t(`match.modeLabel.${mode}`, {
    level: botLevel && !hideLevel ? t(`match.levels.${botLevel}`) : "",
  }).replace(/\s*·\s*$/, "");

  // ----- Entrada VS (uma vez por partida; volta a aparecer na revanche) -----
  const [showIntro, setShowIntro] = useState(
    intro && (source.status === "waiting" || source.status === "active") && !source.result,
  );
  useGameSounds(definition.id, source.view, seat, source.result);
  const prevStatus = useRef(source.status);
  useEffect(() => {
    // revanche local: a partida volta para "waiting" → entrada de novo
    if (intro && prevStatus.current === "finished" && source.status === "waiting")
      setShowIntro(true);
    if (!intro && source.status === "waiting") source.begin?.();
    prevStatus.current = source.status;
  }, [source.status, intro, source]);

  // ----- Resultado (pequena pausa para a última jogada aparecer) -----
  const [showResult, setShowResult] = useState(false);
  useEffect(() => {
    if (source.status !== "finished" || !source.result) {
      setShowResult(false);
      return;
    }
    const id = setTimeout(() => setShowResult(true), 1800); // tempo para ver a animação de fim de cada jogo (tombo, chuva de pedras, cartas)
    return () => clearTimeout(id);
  }, [source.status, source.result]);

  // ----- Jogada inválida: aviso + tremida -----
  const [shakeKey, setShakeKey] = useState(0);
  useEffect(() => {
    if (source.moveErrorAt > 0) setShakeKey(source.moveErrorAt);
  }, [source.moveErrorAt]);

  // ----- Reconexão do adversário (online) -----
  const [goneSince, setGoneSince] = useState<number | null>(null);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const claimed = useRef(false);
  useEffect(() => {
    if (source.opponentConnected || source.status !== "active") {
      setGoneSince(null);
      claimed.current = false;
      return;
    }
    setGoneSince((g) => g ?? Date.now());
    const id = setInterval(() => setNowTick(Date.now()), 250);
    return () => clearInterval(id);
  }, [source.opponentConnected, source.status]);
  const reconnectLeft =
    goneSince === null ? null : Math.max(0, RECONNECT_MS - (nowTick - goneSince));
  useEffect(() => {
    if (reconnectLeft === 0 && !claimed.current) {
      claimed.current = true;
      source.claimTimeout?.();
    }
  }, [reconnectLeft, source]);

  // ----- Tempo do adversário acabou (online): pedir a vitória ao servidor -----
  useEffect(() => {
    if (!source.claimTimeout || source.status !== "active") return;
    const id = setInterval(() => {
      const r = source.readClock(Date.now());
      if (r.running.includes(other) && r.ms[other] === 0) source.claimTimeout?.();
    }, 1000);
    return () => clearInterval(id);
  }, [source, other]);

  // ----- Não sair sem querer de uma partida online valendo -----
  useEffect(() => {
    if (mode === "bot" || source.status !== "active") return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [mode, source.status]);

  // ----- Caber na tela: mede o cabeçalho do app e encolhe a mesa só se ela não couber -----
  useFitLayout();
  const boardBoxRef = useRef<HTMLDivElement | null>(null);
  const fitRef = useRef<HTMLDivElement | null>(null);
  useFitZoom(boardBoxRef, fitRef, source.view != null, shakeKey);

  const [confirmResign, setConfirmResign] = useState(false);

  if (source.status === "error") {
    return (
      <main className="ms-root">
        <div className="ms-center">
          <div className="stack" style={{ alignItems: "center" }}>
            <WifiSlash size={44} />
            <p>{t("match.screen.error")}</p>
            <button type="button" className="btn cw-press" onClick={onExit}>
              {backLabel ?? t("match.result.back")}
            </button>
          </div>
        </div>
      </main>
    );
  }

  const active = source.active;
  const myTurn = active.includes(seat);
  const theirTurn = active.includes(other);
  const railSide = myTurn && theirTurn ? "both" : myTurn ? "me" : theirTurn ? "them" : "none";
  const canAct =
    source.status === "active" && myTurn && !source.pending && !showIntro && !source.result;
  const playing = source.status === "active" || source.status === "waiting";
  const Board = definition.Board;
  const fairHash = source.fairness?.hash ?? null;
  const fairSeed = source.fairness?.seed ?? null;
  const verifyHref =
    fairHash && fairSeed && LUCK_GAMES.includes(definition.id)
      ? `/verificar?semente=${encodeURIComponent(fairSeed)}&hash=${encodeURIComponent(fairHash)}`
      : null;

  return (
    <main
      className="ms-root"
      data-game={definition.id}
      aria-label={t("match.screen.matchOf", { game: gameName })}
    >
      <div className="ms-top">
        <div className="ms-title">
          <GameIcon game={definition.id} />
          <strong>{gameName}</strong>
          <span className="ms-mode">{modeLabel}</span>
        </div>
        <SoundToggle className="ms-iconbtn cw-press" />
        {playing && !source.result ? (
          <button
            type="button"
            className="ms-iconbtn cw-press"
            onClick={() => setConfirmResign(true)}
          >
            <Flag size={16} weight="bold" />
            {t("match.screen.resign")}
          </button>
        ) : (
          <button type="button" className="ms-iconbtn cw-press" onClick={onExit}>
            <SignOut size={16} weight="bold" />
            {t("match.screen.exit")}
          </button>
        )}
      </div>

      <div className="ms-stage">
        <div
          key={shakeKey}
          ref={boardBoxRef}
          className={`ms-board${shakeKey ? " shake" : ""}`}
          data-locked={!canAct}
        >
          <div ref={fitRef} className="ms-fit">
            {source.view != null && (
              <Board
                view={source.view}
                seat={seat}
                canAct={canAct}
                onMove={(m: unknown) => {
                  if (canAct) source.sendMove(m);
                }}
                lastMove={source.lastMove}
              />
            )}
          </div>
          {shakeKey > 0 && source.moveError && (
            <span className="ms-illegal" role="alert">
              {t("match.screen.illegal")}
            </span>
          )}
        </div>

        <div className="ms-side">
          <PlayerStrip
            player={opp}
            seat={other}
            me={false}
            hideLevel={hideLevel}
            active={theirTurn}
            thinking={source.thinking}
            readClock={source.readClock}
            config={source.clockConfig}
          />

          {reconnectLeft !== null && (
            <div className="ms-reconnect" role="status">
              <WifiSlash size={18} weight="bold" />
              {reconnectLeft > 0
                ? t("match.screen.reconnecting", { name: oppName })
                : t("match.screen.reconnectOver")}
              <span className="mono">{formatClock(reconnectLeft)}</span>
            </div>
          )}

          <div
            className="ms-rail"
            data-side={railSide}
            role="status"
            aria-label={t("match.screen.turnRail")}
          >
            <i className="ms-rail-slider" aria-hidden="true" />
            <span>
              {railSide === "both"
                ? t("match.screen.bothTurn")
                : source.pending
                  ? t("match.screen.sending")
                  : t("match.screen.yourTurn")}
            </span>
            <span>
              {railSide === "both"
                ? ""
                : source.thinking
                  ? t("match.screen.thinking")
                  : t("match.screen.theirTurn", { name: oppName })}
            </span>
          </div>

          <PlayerStrip
            player={me}
            seat={seat}
            me
            active={myTurn}
            thinking={false}
            readClock={source.readClock}
            config={source.clockConfig}
          />

          {fairHash && (
            <div className="ms-fair" title={t("match.fairness.hint")}>
              <Fingerprint size={14} weight="bold" aria-hidden="true" />
              <span className="label">{t("match.fairness.label")}</span>
              <code className="mono">{fairHash.slice(0, 12)}…</code>
              <button
                type="button"
                className="ms-fair-copy cw-press"
                aria-label={t("match.fairness.copy")}
                onClick={() => {
                  navigator.clipboard
                    ?.writeText(fairHash)
                    .then(() => toast.success(t("match.fairness.copied")))
                    .catch(() => toast.error(t("common.error")));
                }}
              >
                <Copy size={14} weight="bold" />
              </button>
            </div>
          )}
        </div>
      </div>

      <Sheet
        open={confirmResign}
        onClose={() => setConfirmResign(false)}
        title={t("match.screen.resignTitle")}
        description={
          mode === "ranked" ? t("match.screen.resignCopyRanked") : t("match.screen.resignCopy")
        }
      >
        <div className="ch-actions">
          <button type="button" className="btn cw-press" onClick={() => setConfirmResign(false)}>
            {t("match.screen.resignCancel")}
          </button>
          <button
            type="button"
            className="btn danger cw-press"
            onClick={() => {
              setConfirmResign(false);
              source.resign();
            }}
          >
            <Flag size={16} weight="bold" />
            {t("match.screen.resignConfirm")}
          </button>
        </div>
      </Sheet>

      {showIntro && (
        <VersusIntro
          me={me}
          opponent={opp}
          gameName={gameName}
          modeLabel={modeLabel}
          hideLevel={hideLevel}
          onDone={() => {
            setShowIntro(false);
            source.begin?.();
          }}
        />
      )}

      {showResult && source.result && (
        <ResultPanel
          result={source.result}
          seat={seat}
          ratingDelta={source.ratingDelta}
          rated={mode === "ranked"}
          schoolName={me?.schoolName ?? null}
          onRematch={source.rematch ? () => void source.rematch?.() : undefined}
          onBack={onExit}
          backLabel={backLabel}
          verifyHref={verifyHref}
        />
      )}
    </main>
  );
}

/** Mede a altura real do cabeçalho do app (0 no modo foco) em --app-header, para a conta de "caber na tela". */
function useFitLayout() {
  useLayoutEffect(() => {
    const root = document.documentElement;
    const header = document.querySelector<HTMLElement>(".app-header");
    const set = () =>
      root.style.setProperty(
        "--app-header",
        `${header ? header.getBoundingClientRect().height : 0}px`,
      );
    set();
    if (!header || typeof ResizeObserver === "undefined")
      return () => root.style.removeProperty("--app-header");
    const ro = new ResizeObserver(set);
    ro.observe(header);
    return () => {
      ro.disconnect();
      root.style.removeProperty("--app-header");
    };
  }, []);
}

/**
 * Rede de segurança: se a mesa de um jogo ficar mais alta que o espaço da partida
 * (cartas, duas grades da batalha naval…), aplica `zoom` só o necessário para caber.
 * Xadrez e damas já se medem pelo contêiner e normalmente ficam em zoom 1.
 */
function useFitZoom(
  boxRef: React.RefObject<HTMLDivElement | null>,
  innerRef: React.RefObject<HTMLDivElement | null>,
  ready: boolean,
  remountKey: number,
) {
  useLayoutEffect(() => {
    const box = boxRef.current;
    const inner = innerRef.current;
    if (!ready || !box || !inner || typeof ResizeObserver === "undefined") return;
    let zoom = 1;
    let raf = 0;
    const run = () => {
      raf = 0;
      const avail = box.clientHeight;
      const natural = inner.getBoundingClientRect().height / zoom;
      if (!avail || !natural) return;
      const fit = Math.max(0.62, Math.min(1, Math.floor((avail / natural) * 100) / 100));
      // para crescer de volta exige folga, senão o zoom fica oscilando
      const next = fit < zoom || fit >= zoom + 0.03 ? fit : zoom;
      if (next !== zoom) {
        zoom = next;
        inner.style.setProperty("zoom", zoom === 1 ? "" : String(zoom));
        box.dataset["zoomed"] = zoom === 1 ? "" : "1";
      }
    };
    const ro = new ResizeObserver(() => {
      if (!raf) raf = requestAnimationFrame(run);
    });
    ro.observe(box);
    ro.observe(inner);
    run();
    return () => {
      ro.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [boxRef, innerRef, ready, remountKey]);
}
