import type { CSSProperties } from "react";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useCountUp, useInView } from "./fx";

function Num({
  to,
  from = 0,
  wait,
  pre = "",
  post = "",
}: {
  to: number;
  from?: number;
  wait: boolean;
  pre?: string;
  post?: string;
}) {
  // Sem JS (ou já visto) mostra o valor final; esperando a entrada, parte de `from`.
  const v = useCountUp(wait ? from : to, 1100);
  return (
    <b>
      {pre}
      {v}
      {post}
    </b>
  );
}

/** Fatos rápidos: entram saltando um por um e os números contam a partir do zero. */
export function Facts() {
  const { t } = useTranslation();
  const [ref, seen, armed] = useInView<HTMLElement>();
  const items = [
    <Num key="a" to={13} wait={armed} post="+" />,
    <Num key="b" to={0} from={50} wait={armed} pre="R$ " />,
    <Num key="c" to={6} wait={armed} />,
    <b key="d">{t("site.trust.noLinkTitle")}</b>,
  ];
  const labels = [t("site.trust.age"), t("site.trust.free"), t("home.facts.games"), t("site.trust.noLink")];
  return (
    <section ref={ref} className={`hm-facts ${seen ? "is-in" : ""} ${armed ? "is-wait" : ""}`} aria-label={t("site.trust.label")}>
      <ul>
        {items.map((n, i) => (
          <li key={i} style={{ "--k": i } as CSSProperties}>
            {n}
            <span>{labels[i]}</span>
          </li>
        ))}
      </ul>
      <Link to="/faq" className="hm-more">
        {t("site.trust.more")} <span aria-hidden="true">→</span>
      </Link>
    </section>
  );
}
