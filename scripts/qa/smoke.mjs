// QA de fumaça: abre cada tela (públicas e logadas) com o Supabase SIMULADO no navegador,
// clica em todos os botões/links visíveis e registra erros de console e de página.
// Uso: BASE=http://localhost:5190 node scripts/qa/smoke.mjs [saida]
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import fs from "node:fs";
import path from "node:path";

const BASE = process.env.BASE ?? "http://localhost:5190";
const OUT = process.argv[2] ?? "qa-out";
fs.mkdirSync(OUT, { recursive: true });
const env = fs.readFileSync(new URL("../../.env", import.meta.url), "utf8");
const SUPA = /VITE_SUPABASE_URL="?([^"\n]+)/.exec(env)[1];
const ref = new URL(SUPA).hostname.split(".")[0];
const UID = "00000000-0000-4000-8000-000000000001";
const SCHOOL = "00000000-0000-4000-8000-0000000000aa";
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const jwt = `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: UID, role: "authenticated", exp: 4102444800, aud: "authenticated", email: "qa@example.com" })}.sig`;
const user = { id: UID, aud: "authenticated", role: "authenticated", email: "qa@example.com", app_metadata: { provider: "google" }, user_metadata: { full_name: "Lucas Martins Oliveira" }, created_at: "2026-01-01T00:00:00Z" };
const profile = {
  id: UID, full_name: "Lucas Martins Oliveira", birth_date: "2010-05-10", phone: "+5511999999999", public_name: "Lucas M. Oliveira",
  user_code: "LUCAS#1234", user_code_slug: "LUCAS1234", hide_surname: false, avatar_id: "avatar-01", school_id: SCHOOL, city_id: null,
  state_code: "SP", country_code: "BR", grade: "9EF", class_letter: "A", shift: "manha", level: 3, xp: 420, theme: process.env.THEME ?? "dark", locale: process.env.LOCALE ?? "pt-BR",
  onboarding_completed: process.env.ONBOARDING !== "0", onboarding_step: process.env.ONBOARDING === "0" ? Number(process.env.STEP ?? 1) : 8, status: "active", blocked_underage: false,
  is_adult: false, suspended_until: null, school_locked_until: null, class_changed_at: null, friend_requests_policy: "everyone",
  notification_preferences: {}, last_seen_at: "2026-12-21T12:00:00Z", created_at: "2026-01-01T00:00:00Z", updated_at: "2026-12-21T12:00:00Z",
};
const school = { id: SCHOOL, inep_code: "35000001", name: "Escola Estadual Fernão Dias", short_name: "E.E. Fernão Dias", city_id: null, state_code: "SP", country_code: "BR", network: "publica" };
const ROLE = process.env.ROLE ?? "admin";

async function mock(page, loggedIn) {
  await page.route(`${SUPA}/**`, async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const single = (req.headers()["accept"] ?? "").includes("vnd.pgrst.object");
    const p = url.pathname;
    if (process.env.DEBUG) console.log("  mock", req.method(), p + url.search.slice(0, 120));
    const json = (body, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
    if (p.startsWith("/auth/v1/user")) return loggedIn ? json(user) : json({ message: "no session" }, 401);
    if (p.startsWith("/auth/v1/")) return json({});
    if (p.startsWith("/realtime")) return route.abort();
    if (p.startsWith("/rest/v1/rpc/")) {
      const fn = p.split("/").pop();
      if (fn === "has_role") return json(ROLE === "admin");
      if (fn === "search_schools") return json([school]);
      // RANK_ROWS=n simula n linhas no ranking (para conferir o pódio).
      if (fn === "get_ranking" && process.env.RANK_ROWS) {
        const names = ["Ana Paula", "Bruno K.", "Carla M.", "Diego S.", "Eva R.", "Fábio T."];
        return json(Array.from({ length: Number(process.env.RANK_ROWS) }, (_, i) => ({
          entity_id: `e${i}`, name: names[i % 6], avatar_id: "avatar-0" + ((i % 9) + 1), school_id: school.id,
          points: 1200 - i * 85, position: i + 1, wins: 10 - i, losses: i, draws: 1, matches: 11,
        })));
      }
      return json(single ? null : []);
    }
    if (p.startsWith("/rest/v1/")) {
      const table = p.split("/").pop();
      if (req.method() !== "GET") return json(single ? {} : []);
      const rows = { profiles: [profile], schools: [school], public_profiles: [{ ...profile, full_name: undefined, phone: undefined, birth_date: undefined }], games: [] }[table] ?? [];
      return json(single ? (rows[0] ?? null) : rows);
    }
    return json({});
  });
  if (loggedIn) {
    const session = { access_token: jwt, refresh_token: "qa", token_type: "bearer", expires_in: 3600, expires_at: 4102444800, user };
    await page.addInitScript(([k, v]) => localStorage.setItem(k, v), [`sb-${ref}-auth-token`, JSON.stringify(session)]);
  }
}

const routes = (process.env.ROUTES ?? "/,/entrar,/termos,/privacidade,/sobre,/faq,/nao-existe,/inicio,/jogar,/jogar/xadrez,/jogar/damas,/jogar/domino,/jogar/batalha-naval,/jogar/truco-paulista,/jogar/truco-mineiro,/ranking,/perfil,/amigos,/configuracoes,/suporte,/notificacoes,/admin,/u/LUCAS1234").split(",");
const widths = (process.env.WIDTHS ?? "390,1280").split(",").map(Number);
const report = [];
const browser = await chromium.launch();
for (const w of widths) {
  for (const r of routes) {
    const loggedIn = !["/", "/entrar", "/termos", "/privacidade", "/sobre", "/faq", "/nao-existe"].includes(r);
    const ctx = await browser.newContext({ viewport: { width: w, height: w < 600 ? 844 : 900 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
    page.on("console", (m) => { if (m.type() === "error") errors.push(`console: ${m.text().slice(0, 300)}`); });
    await mock(page, loggedIn);
    let status = "ok";
    try {
      const resp = await page.goto(BASE + r, { waitUntil: "networkidle", timeout: 30000 });
      if (resp && resp.status() >= 500) status = `http ${resp.status()}`;
    } catch (e) { status = `goto: ${e.message.split("\n")[0]}`; }
    await page.waitForTimeout(Number(process.env.WAIT ?? 2500));
    if (process.env.SKIP_INTRO) {
      await page.getByRole("button", { name: /pular|skip/i }).first().click({ timeout: 3000 }).catch(() => {});
      await page.waitForTimeout(Number(process.env.SKIP_INTRO));
    }
    const finalUrl = page.url().replace(BASE, "");
    const name = `${w}${r.replace(/[^a-z0-9]+/gi, "_") || "_home"}`;
    await page.screenshot({ path: path.join(OUT, `${name}.png`), fullPage: true }).catch(() => {});
    // clica em todos os botões visíveis que não saem da página
    const clicked = [];
    if (process.env.CLICK !== "0") {
      const handles = await page.$$("main button:not([disabled]), main [role=tab], main [role=switch], header button, nav button");
      for (const h of handles.slice(0, 40)) {
        try {
          if (!(await h.isVisible())) continue;
          const label = ((await h.getAttribute("aria-label")) ?? (await h.innerText())).trim().slice(0, 40);
          const before = page.url();
          await h.click({ timeout: 2000 });
          await page.waitForTimeout(250);
          clicked.push(label);
          await page.keyboard.press("Escape").catch(() => {});
          if (page.url() !== before) { await page.goto(before, { waitUntil: "networkidle" }).catch(() => {}); break; }
        } catch {}
      }
    }
    const horizontalOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1).catch(() => null);
    report.push({ width: w, route: r, finalUrl, status, horizontalOverflow, errors: [...new Set(errors)].slice(0, 10), clicked: clicked.length });
    await ctx.close();
  }
}
await browser.close();
fs.writeFileSync(path.join(OUT, "report.json"), JSON.stringify(report, null, 2));
for (const x of report) {
  const bad = x.status !== "ok" || x.errors.length || x.horizontalOverflow;
  console.log(`${bad ? "✗" : "✓"} ${x.width} ${x.route} -> ${x.finalUrl} [${x.status}] cliques=${x.clicked}${x.horizontalOverflow ? " OVERFLOW" : ""}${x.errors.length ? "\n    " + x.errors.join("\n    ") : ""}`);
}
