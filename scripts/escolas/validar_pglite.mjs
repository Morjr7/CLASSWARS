// Valida as migrações num Postgres em memória (PGlite) com stubs do Supabase (auth.uid, auth.role, papéis).
// Uso: numa pasta temporária, `bun add @electric-sql/pglite` e copie este arquivo para lá; depois
//   bun validar_pglite.mjs drizzle/migrations/0000_*.sql ... 0004_*.sql  (TESTS=testes.sql opcional:
//   blocos começando com "-- TEST nome" rodam isolados e mostram o resultado da última query).
import { PGlite } from "@electric-sql/pglite";
import { unaccent } from "@electric-sql/pglite/contrib/unaccent";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { readFileSync } from "node:fs";

const db = await PGlite.create({ extensions: { unaccent, pg_trgm, pgcrypto } });
await db.exec(`
create schema extensions;
create schema auth;
create role anon nologin; create role authenticated nologin; create role service_role nologin;
grant usage on schema public, extensions to anon, authenticated, service_role;
create table auth.users(id uuid primary key default gen_random_uuid(), email text, created_at timestamptz default now());
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true),'')::uuid $$;
create function auth.role() returns text language sql stable as $$ select nullif(current_setting('request.jwt.claim.role', true),'') $$;
grant usage on schema auth to anon, authenticated, service_role;
grant execute on function auth.uid() to anon, authenticated, service_role;
`);
for (const f of process.argv.slice(2)) {
  const sql = readFileSync(f, "utf8");
  const t = Date.now();
  try {
    await db.exec(sql);
    console.log("OK", f, `${Date.now() - t}ms`);
  } catch (e) {
    console.log("FAIL", f, e.message, e.position ? `pos ${e.position}: ` + sql.slice(Math.max(0, e.position - 200), e.position + 100) : "");
    process.exit(1);
  }
}
if (process.env.TESTS) {
  const sql = readFileSync(process.env.TESTS, "utf8");
  // Cada bloco separado por "-- TEST" roda isolado; mostra o resultado da última query.
  for (const block of sql.split(/^-- TEST /m).slice(1)) {
    const name = block.split("\n")[0];
    try {
      const res = await db.exec(block.split("\n").slice(1).join("\n"));
      const last = res[res.length - 1];
      console.log("TEST", name, "=>", JSON.stringify(last?.rows ?? []).slice(0, 1500));
    } catch (e) {
      console.log("TEST", name, "=> ERROR", e.message);
    }
    await db.exec("reset role; select set_config('request.jwt.claim.sub','',false);");
  }
}
