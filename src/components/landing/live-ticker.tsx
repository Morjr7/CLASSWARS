import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { prefersReduced } from "./fx";
import { GameMark } from "./stickers";

/*
 * Faixa "ao vivo" com partidas fictícias (marcada como exemplo). Os placares mudam
 * sozinhos de tempos em tempos: o número novo cai no lugar e o lado que pontuou pisca.
 * Quando alguém fecha a partida, aparece "FIM" e o jogo recomeça do zero.
 */
type Match = { g: string; a: string; sa: string; b: string; sb: string; pa: number; pb: number; max: number; step: number };
const START: Match[] = [
  { g: "xadrez", a: "Lucas M.", sa: "E.E. Vila Nova", b: "Bia R.", sb: "Col. Horizonte", pa: 1, pb: 1, max: 3, step: 1 },
  { g: "truco-paulista", a: "Davi S.", sa: "ETEC Ribeirão", b: "Nina F.", sb: "E.M. Jardim Sul", pa: 9, pb: 8, max: 12, step: 3 },
  { g: "domino", a: "Caio P.", sa: "Col. Horizonte", b: "Léo A.", sb: "E.E. Vila Nova", pa: 34, pb: 21, max: 50, step: 7 },
  { g: "batalha-naval", a: "Ana L.", sa: "E.M. Jardim Sul", b: "Rafa T.", sb: "ETEC Ribeirão", pa: 12, pb: 14, max: 17, step: 1 },
  { g: "damas", a: "Júlia C.", sa: "E.E. Vila Nova", b: "Theo B.", sb: "ETEC Ribeirão", pa: 0, pb: 1, max: 3, step: 1 },
  { g: "truco-mineiro", a: "Gabi O.", sa: "Col. Horizonte", b: "Enzo V.", sb: "E.M. Jardim Sul", pa: 6, pb: 10, max: 12, step: 3 },
];

type Flash = { i: number; side: "a" | "b"; n: number; done: boolean };

export function LiveTicker() {
  const { t } = useTranslation();
  const [list, setList] = useState(START);
  const [flash, setFlash] = useState<Flash | null>(null);
  const cur = useRef(START);

  useEffect(() => {
    if (prefersReduced()) return;
    let id = 0;
    let n = 0;
    const tick = () => {
      id = window.setTimeout(
        () => {
          n++;
          const next = cur.current.map((m) => ({ ...m }));
          const i = Math.floor(Math.random() * next.length);
          const m = next[i]!;
          if (m.pa >= m.max || m.pb >= m.max) {
            m.pa = 0;
            m.pb = 0;
            setFlash({ i, side: "a", n, done: false });
          } else {
            const side = Math.random() < 0.5 ? "a" : "b";
            const add = m.step === 1 ? 1 : 1 + Math.floor(Math.random() * m.step);
            if (side === "a") m.pa = Math.min(m.max, m.pa + add);
            else m.pb = Math.min(m.max, m.pb + add);
            setFlash({ i, side, n, done: m.pa >= m.max || m.pb >= m.max });
          }
          cur.current = next;
          setList(next);
          tick();
        },
        1400 + Math.random() * 1600,
      );
    };
    tick();
    return () => window.clearTimeout(id);
  }, []);

  const items = list.map((m, i) => {
    const f = flash?.i === i ? flash : null;
    return (
      <li key={m.g} className={`hm-tick ${f ? `is-flash is-${f.side}` : ""}`}>
        <span className="hm-tick-mark" aria-hidden="true">
          <GameMark game={m.g} />
        </span>
        <span className="hm-tick-game">{t(`site.games.${m.g}`)}</span>
        <span className="hm-tick-a">
          <b>{m.a}</b> <small>{m.sa}</small>
        </span>
        <span className="hm-tick-score" key={f ? `s${f.n}` : "s"}>
          <span className={f?.side === "a" ? "is-up" : ""}>{m.pa}</span>
          <i>-</i>
          <span className={f?.side === "b" ? "is-up" : ""}>{m.pb}</span>
        </span>
        <span className="hm-tick-b">
          <b>{m.b}</b> <small>{m.sb}</small>
        </span>
        {f?.done && <span className="hm-tick-end">{t("home.ticker.end")}</span>}
      </li>
    );
  });
  return (
    <section className="hm-ticker" aria-label={t("home.ticker.aria")}>
      <p className="hm-ticker-label">
        <span className="hm-live-dot" aria-hidden="true" />
        {t("home.ticker.label")}
        <span className="hm-tag">{t("home.example")}</span>
      </p>
      <div className="hm-ticker-track">
        <ul className="hm-ticker-run">{items}</ul>
        <ul className="hm-ticker-run" aria-hidden="true">
          {items}
        </ul>
      </div>
    </section>
  );
}
