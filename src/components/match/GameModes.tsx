import "./match.css";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { QRCodeSVG } from "qrcode.react";
import {
  ArrowLeft,
  ArrowRight,
  CaretRight,
  Copy,
  LinkSimple,
  Robot,
  ShareNetwork,
  Sword,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import { Sheet } from "@/components/classwars/ui";
import type { BotLevel, GameId } from "@/games/types";
import { hasGame, preloadGame } from "@/games/registry";
import { formatClock } from "@/games/clock";
import { GAME_META, GameArt } from "./GameArt";
import { createChallenge, useMatchmaking, watchChallenge } from "./online";

const LEVELS: BotLevel[] = ["facil", "medio", "dificil"];

/** Página de um jogo: escolher Ranqueada, Desafiar amigo ou Contra o computador. */
export function GameModes({
  gameId,
  rating,
  placementLeft,
}: {
  gameId: GameId;
  rating: number | null;
  placementLeft: number | null;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const ready = hasGame(gameId);
  const [sheet, setSheet] = useState<"" | "ranked" | "friend">("");
  const [botOpen, setBotOpen] = useState(false);
  const [level, setLevel] = useState<BotLevel>("medio");
  const noLevel = gameId === "domino" || gameId === "truco-paulista" || gameId === "truco-mineiro";
  const luckLevels = t("match.lobby.luckLevels", { returnObjects: true }) as string[];
  useEffect(() => preloadGame(gameId), [gameId]);

  const modes = [
    { key: "ranked" as const, Icon: Sword },
    { key: "friend" as const, Icon: LinkSimple },
  ];

  return (
    <main className="app-main" style={{ maxWidth: 780 }}>
      <Link to="/jogar" className="ghost">
        <ArrowLeft size={14} weight="bold" />
        {t("match.modes.back")}
      </Link>
      <header className="gm-hero">
        <GameArt game={gameId} />
        <div>
          <h1>{t(`games.${gameId}`)}</h1>
          <p className="muted">{t(`gameDescriptions.${gameId}`)}</p>
          <div className="gm-meta">
            <span className="gm-tag">
              {t("match.lobby.time")} {t(`match.clockLabels.${gameId}`)}
            </span>
            <span className="gm-tag">
              {t("match.lobby.luck")} {luckLevels[GAME_META[gameId].luck]}
            </span>
          </div>
        </div>
      </header>
      <div className="gm-ratingbar">
        <div>
          <p className="label">{t("match.modes.yourRating")}</p>
          {placementLeft != null && placementLeft > 0 && (
            <p className="help">{t("match.lobby.placement", { count: 10 - placementLeft })}</p>
          )}
        </div>
        <strong>{rating ?? 1000}</strong>
      </div>
      {!ready && <p className="gm-notice">{t("match.modes.notReady")}</p>}
      <p className="label" style={{ marginBottom: 12 }}>
        {t("match.modes.title")}
      </p>
      <div className="gm-modes">
        {modes.map(({ key, Icon }, i) => (
          <button
            key={key}
            type="button"
            className="gm-mode cw-press"
            style={{ ["--i" as string]: i }}
            disabled={!ready}
            onClick={() => setSheet(key)}
          >
            <span className="gm-mode-num" aria-hidden="true">
              {String(i + 1).padStart(2, "0")}
            </span>
            <span className="gm-mode-icon">
              <Icon size={30} weight="bold" />
            </span>
            <span>
              <h3>{t(`match.modes.${key}`)}</h3>
              <p>{t(`match.modes.${key}Copy`)}</p>
            </span>
            <ArrowRight className="gm-arrow" size={22} />
          </button>
        ))}
        <div>
          <button
            type="button"
            className="gm-mode cw-press"
            style={{ ["--i" as string]: 2 }}
            disabled={!ready}
            aria-expanded={botOpen}
            aria-controls="gm-levels"
            onClick={() =>
              noLevel
                ? void navigate({
                    to: "/jogar/$jogo/computador",
                    params: { jogo: gameId },
                    search: { nivel: "medio" },
                  })
                : setBotOpen((o) => !o)
            }
          >
            <span className="gm-mode-icon">
              <Robot size={26} weight="bold" />
            </span>
            <span>
              <h3>{t("match.modes.bot")}</h3>
              <p>{t("match.modes.botCopy")}</p>
            </span>
            <CaretRight className="gm-arrow" size={22} />
          </button>
          {ready && (
            <div className="gm-levels" id="gm-levels">
              {!noLevel && <p className="label">{t("match.levels.title")}</p>}
              {!noLevel && (
              <div className="gm-level-grid" role="radiogroup" aria-label={t("match.levels.title")}>
                {LEVELS.map((l, i) => (
                  <button
                    key={l}
                    type="button"
                    id={`gm-level-${l}`}
                    role="radio"
                    aria-checked={level === l}
                    tabIndex={level === l ? 0 : -1}
                    className="gm-level cw-press"
                    onClick={() => setLevel(l)}
                    onKeyDown={(event) => {
                      const current = LEVELS.indexOf(level);
                      let next = current;
                      if (event.key === "ArrowRight" || event.key === "ArrowDown") {
                        next = (current + 1) % LEVELS.length;
                      } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
                        next = (current - 1 + LEVELS.length) % LEVELS.length;
                      } else if (event.key === "Home") {
                        next = 0;
                      } else if (event.key === "End") {
                        next = LEVELS.length - 1;
                      } else {
                        return;
                      }
                      event.preventDefault();
                      const nextLevel = LEVELS[next];
                      setLevel(nextLevel);
                      document.getElementById(`gm-level-${nextLevel}`)?.focus();
                    }}
                  >
                    <span className="gm-bars" aria-hidden="true">
                      {[0, 1, 2].map((b) => (
                        <i key={b} className={b <= i ? "on" : ""} />
                      ))}
                    </span>
                    <strong>{t(`match.levels.${l}`)}</strong>
                    <small>{t(`match.levels.${l}Copy`)}</small>
                  </button>
                ))}
              </div>
              )}
              <button
                type="button"
                className="btn primary gm-start cw-press cw-cta"
                onClick={() =>
                  void navigate({
                    to: "/jogar/$jogo/computador",
                    params: { jogo: gameId },
                    search: { nivel: noLevel ? "medio" : level },
                  })
                }
              >
                {t("match.levels.start")}
                <ArrowRight size={16} weight="bold" />
              </button>
            </div>
          )}
        </div>
      </div>
      <RankedQueue
        gameId={gameId}
        open={sheet === "ranked"}
        onClose={() => setSheet("")}
        onPlayBot={() => {
          setSheet("");
          setBotOpen(true);
        }}
      />
      <ChallengeSheet gameId={gameId} open={sheet === "friend"} onClose={() => setSheet("")} />
    </main>
  );
}

/** Fila ranqueada: radar animado, contador, faixa de rating abrindo a cada 10 s. */
function RankedQueue({
  gameId,
  open,
  onClose,
  onPlayBot,
}: {
  gameId: GameId;
  open: boolean;
  onClose: () => void;
  onPlayBot: () => void;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const mm = useMatchmaking(gameId);
  const { join, leave, status, matchId } = mm;
  useEffect(() => {
    if (open && status === "idle") void join();
  }, [open, status, join]);
  useEffect(() => {
    if (status !== "matched" || !matchId) return;
    const id = setTimeout(
      () => void navigate({ to: "/partida/$id", params: { id: matchId } }),
      900,
    );
    return () => clearTimeout(id);
  }, [status, matchId, navigate]);
  const close = () => {
    if (status === "searching") void leave();
    onClose();
  };
  const range = 50 * (1 + Math.floor(mm.elapsedMs / 10_000));
  const dots = [
    [12, 30],
    [70, 18],
    [44, 66],
    [86, 72],
    [26, 80],
  ];
  return (
    <Sheet open={open} onClose={close} title={t("match.queue.title")}>
      <div className="stack">
        {mm.status === "error" ? (
          <>
            <p className="muted">
              {mm.error === "unavailable"
                ? t("match.queue.unavailable")
                : mm.error === "queue_lost"
                  ? t("match.queue.queueLost")
                  : t(`online.errors.${mm.error ?? ""}`, { defaultValue: t("match.queue.error") })}
            </p>
            <div className="ch-actions">
              <button type="button" className="btn cw-press" onClick={close}>
                {t("common.close")}
              </button>
              <button type="button" className="btn cw-press" onClick={() => void mm.join()}>
                {t("match.queue.retry")}
              </button>
              <button type="button" className="btn primary cw-press" onClick={onPlayBot}>
                <Robot size={16} weight="bold" />
                {t("match.queue.playBot")}
              </button>
            </div>
          </>
        ) : mm.status === "matched" ? (
          <p className="qu-found display" role="status" aria-live="assertive">{t("match.queue.found")}</p>
        ) : (
          <>
            <div className="qu-radar" aria-hidden="true">
              <div className="qu-dots">
                {dots.map(([x, y], i) => (
                  <i
                    key={i}
                    style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${i * 270}ms` }}
                  />
                ))}
              </div>
            </div>
            <div aria-live="polite">
              <p className="label" style={{ textAlign: "center" }}>
                {t("match.queue.elapsed")}
              </p>
              <p className="qu-time">{formatClock(mm.elapsedMs)}</p>
              <p className="muted" style={{ textAlign: "center" }}>
                {mm.elapsedMs >= 10_000
                  ? t("match.queue.widening", { range })
                  : t("match.queue.searching")}
              </p>
            </div>
            <p className="help">{t("match.queue.tip")}</p>
            <button type="button" className="btn cw-press" onClick={close}>
              {t("match.queue.cancel")}
            </button>
          </>
        )}
      </div>
    </Sheet>
  );
}

/** Desafio por link: gera, copia, compartilha e mostra QR. */
function ChallengeSheet({
  gameId,
  open,
  onClose,
}: {
  gameId: GameId;
  open: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const [state, setState] = useState<
    { s: "idle" } | { s: "busy" } | { s: "ok"; url: string } | { s: "error"; msg: string }
  >({ s: "idle" });
  const navigate = useNavigate();
  const [code, setCode] = useState<string | null>(null);
  const createAttempt = useRef(0);
  useEffect(() => {
    // Invalida qualquer criação que ainda esteja aguardando a rede ao fechar/reabrir.
    createAttempt.current += 1;
    setCode(null);
    setState({ s: "idle" });
    return () => {
      createAttempt.current += 1;
    };
  }, [open]);
  useEffect(() => {
    if (!code || !open) return;
    return watchChallenge(
      code,
      (matchId) => void navigate({ to: "/partida/$id", params: { id: matchId } }),
      () => {
        setCode(null);
        setState({ s: "error", msg: "expired" });
      },
    );
  }, [code, open, navigate]);
  const create = async () => {
    const attempt = ++createAttempt.current;
    setState({ s: "busy" });
    try {
      const { url, code: challengeCode } = await createChallenge(gameId);
      if (attempt !== createAttempt.current) return;
      setCode(challengeCode);
      setState({ s: "ok", url });
    } catch (e) {
      if (attempt !== createAttempt.current) return;
      setState({ s: "error", msg: e instanceof Error ? e.message : "error" });
    }
  };
  const gameName = t(`games.${gameId}`);
  const copyLink = async (url: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const field = document.createElement("textarea");
        field.value = url;
        field.setAttribute("readonly", "");
        field.style.position = "fixed";
        field.style.opacity = "0";
        document.body.appendChild(field);
        field.select();
        const copied = document.execCommand("copy");
        field.remove();
        if (!copied) throw new Error("clipboard_unavailable");
      }
      toast.success(t("match.challenge.copied"));
    } catch {
      toast.error(t("common.error"));
    }
  };
  const share = async (url: string) => {
    const shareText = t("match.challenge.shareText", { game: gameName });
    if (navigator.share) {
      try {
        await navigator.share({ title: "ClassWars", text: shareText, url });
        return;
      } catch (error) {
        // Fechar o seletor nativo é uma escolha do usuário, não uma falha de compartilhamento.
        if (error instanceof Error && error.name === "AbortError") return;
      }
    }
    window.open(
      `https://wa.me/?text=${encodeURIComponent(`${shareText} ${url}`)}`,
      "_blank",
      "noopener,noreferrer",
    );
  };
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t("match.challenge.title")}
      description={t("match.challenge.copy")}
    >
      <div className="stack">
        {state.s === "ok" ? (
          <>
            <div className="ch-qr" aria-label={t("match.challenge.qr")} role="img">
              <QRCodeSVG value={state.url} size={168} bgColor="#ffffff" fgColor="#0a0a0a" />
            </div>
            <div className="ch-link">
              <LinkSimple size={16} />
              <span>{state.url}</span>
            </div>
            <div className="ch-actions">
              <button
                type="button"
                className="btn cw-press"
                onClick={() => void copyLink(state.url)}
              >
                <Copy size={16} weight="bold" />
                {t("match.challenge.copyLink")}
              </button>
              <button
                type="button"
                className="btn primary cw-press"
                onClick={() => void share(state.url)}
              >
                <ShareNetwork size={16} weight="bold" />
                {t("match.challenge.share")}
              </button>
            </div>
            <p className="help" role="status" aria-live="polite">{t("match.challenge.waiting")}</p>
          </>
        ) : (
          <>
            {state.s === "error" && (
              <p className="muted" role="alert">
                {state.msg === "unavailable"
                  ? t("match.challenge.unavailable")
                  : state.msg === "expired"
                    ? t("match.challenge.expired")
                    : t(`online.errors.${state.msg}`, { defaultValue: t("match.challenge.error") })}
              </p>
            )}
            <button
              type="button"
              className="btn primary cw-press cw-cta"
              disabled={state.s === "busy"}
              onClick={() => void create()}
            >
              <LinkSimple size={16} weight="bold" />
              {t("match.challenge.create")}
            </button>
          </>
        )}
      </div>
    </Sheet>
  );
}
