import { useTranslation } from "react-i18next";

/** Faixa "ao vivo" com partidas fictícias, marcada como exemplo. */
const MATCHES = [
  ["xadrez", "Lucas M.", "E.E. Vila Nova", "Bia R.", "Col. Horizonte", "1-0"],
  ["truco-paulista", "Davi S.", "ETEC Ribeirão", "Nina F.", "E.M. Jardim Sul", "12-9"],
  ["domino", "Caio P.", "Col. Horizonte", "Léo A.", "E.E. Vila Nova", "3-1"],
  ["batalha-naval", "Ana L.", "E.M. Jardim Sul", "Rafa T.", "ETEC Ribeirão", "17-14"],
  ["damas", "Júlia C.", "E.E. Vila Nova", "Theo B.", "ETEC Ribeirão", "1-0"],
  ["truco-mineiro", "Gabi O.", "Col. Horizonte", "Enzo V.", "E.M. Jardim Sul", "12-6"],
] as const;

export function LiveTicker() {
  const { t } = useTranslation();
  const items = MATCHES.map(([g, a, sa, b, sb, sc]) => (
    <li key={`${g}${a}`} className="hm-tick">
      <span className="hm-tick-game">{t(`site.games.${g}`)}</span>
      <span>
        <b>{a}</b> <small>{sa}</small>
      </span>
      <span className="hm-tick-score">{sc}</span>
      <span>
        <b>{b}</b> <small>{sb}</small>
      </span>
    </li>
  ));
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
