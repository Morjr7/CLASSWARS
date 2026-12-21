import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { CheckCircle, XCircle } from "@phosphor-icons/react";
import { PublicHeader, Footer } from "@/components/layout/layout";
import { meta } from "@/lib/i18n";

// Sorteio verificável (docs/arquitetura-partidas.md §2.4): no início da partida o servidor
// publica SHA-256(semente) em hexadecimal; no fim revela a semente. Aqui qualquer pessoa confere.
export async function sha256Hex(text: string) {
  const data = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

type Search = { semente?: string | undefined; hash?: string | undefined };

export const Route = createFileRoute("/verificar")({
  head: () =>
    meta("Verificar sorteio", "Confira que as cartas e pedras da sua partida não foram trocadas no meio do jogo."),
  validateSearch: (s: Record<string, unknown>): Search => ({
    semente: typeof s["semente"] === "string" ? s["semente"].slice(0, 200) : undefined,
    hash: typeof s["hash"] === "string" ? s["hash"].slice(0, 128) : undefined,
  }),
  component: Verify,
});

function Verify() {
  const { t } = useTranslation();
  const search = Route.useSearch();
  const [seed, setSeed] = useState(search.semente ?? "");
  const [hash, setHash] = useState(search.hash ?? "");
  const [computed, setComputed] = useState("");
  useEffect(() => {
    let alive = true;
    if (!seed) {
      setComputed("");
      return;
    }
    void sha256Hex(seed).then((h) => alive && setComputed(h));
    return () => {
      alive = false;
    };
  }, [seed]);
  const expected = hash.trim().toLowerCase();
  const verdict = !seed || !expected ? null : computed === expected;
  return (
    <>
      <PublicHeader />
      <main className="legal verify-page">
        <h1>{t("verify.title")}</h1>
        <p>{t("verify.intro")}</p>
        <ol className="verify-steps" style={{ margin: "18px 0 24px", paddingLeft: 22, display: "grid", gap: 8 }}>
          <li>{t("verify.step1")}</li>
          <li>{t("verify.step2")}</li>
          <li>{t("verify.step3")}</li>
        </ol>
        <div className="field" style={{ marginBottom: 14 }}>
          <label htmlFor="verify-hash">{t("verify.hash")}</label>
          <input
            id="verify-hash"
            value={hash}
            onChange={(e) => setHash(e.target.value)}
            spellCheck={false}
            autoComplete="off"
            inputMode="text"
            style={{ fontFamily: "var(--font-mono, monospace)" }}
          />
        </div>
        <div className="field" style={{ marginBottom: 14 }}>
          <label htmlFor="verify-seed">{t("verify.seed")}</label>
          <input
            id="verify-seed"
            value={seed}
            onChange={(e) => setSeed(e.target.value)}
            spellCheck={false}
            autoComplete="off"
            style={{ fontFamily: "var(--font-mono, monospace)" }}
          />
        </div>
        {computed && (
          <p className="help" style={{ wordBreak: "break-all" }}>
            {t("verify.computed")}:{" "}
            <code style={{ wordBreak: "break-all", whiteSpace: "normal" }}>{computed}</code>
          </p>
        )}
        <div role="status" aria-live="polite" className="notice" style={{ marginTop: 16 }}>
          {verdict === null && t("verify.waiting")}
          {verdict === true && (
            <span className="flex" style={{ gap: 8, alignItems: "center" }}>
              <CheckCircle size={22} weight="fill" aria-hidden /> {t("verify.ok")}
            </span>
          )}
          {verdict === false && (
            <span className="flex" style={{ gap: 8, alignItems: "center", color: "var(--danger, #e5484d)" }}>
              <XCircle size={22} weight="fill" aria-hidden /> {t("verify.fail")}
            </span>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
