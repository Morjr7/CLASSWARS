import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { createJudge, defaultDeps } from "./judge.server";
import { setEngineForTests } from "./engines";
import { createMemoryRepo } from "./__fixtures__/memory-repo";
import { tttEngine, type TttView } from "./__fixtures__/tic-tac-toe";
import { MatchError } from "./errors";
import type { AnyEngine } from "./engines";

let now = 1_800_000_000_000;
const clock = () => now;
let db: ReturnType<typeof createMemoryRepo>;
let judge: ReturnType<typeof createJudge>;
let n = 0;
const uuid = () => `00000000-0000-4000-9000-${String(++n).padStart(12, "0")}`;

setEngineForTests("damas", tttEngine as unknown as AnyEngine);
afterAll(() => setEngineForTests("damas", null));

beforeEach(() => {
  now += 86_400_000;
  db = createMemoryRepo(clock);
  judge = createJudge(db.repo, { ...defaultDeps, now: clock, uuid });
  for (const id of ["ana", "bia", "cris"]) db.addPlayer(id);
});

async function newMatch() {
  const matchId = await judge.startMatch({ gameId: "damas", mode: "ranked", players: ["ana", "bia"] });
  const m = db.matches.get(matchId)!;
  return { matchId, first: m.player1Id!, second: m.player2Id! };
}
const code = async (p: Promise<unknown>) => p.then(() => "ok", (e: unknown) => (e instanceof MatchError ? e.code : String(e)));

describe("Juiz", () => {
  it("cada jogador recebe só a própria visão (nunca a do outro)", async () => {
    const { matchId, first, second } = await newMatch();
    const a = await judge.getMyView(first, matchId);
    const b = await judge.getMyView(second, matchId);
    const st = db.states.get(matchId)!.state as { secrets: [string, string] };
    expect((a.view as TttView).mySecret).toBe(st.secrets[0]);
    expect((b.view as TttView).mySecret).toBe(st.secrets[1]);
    expect(JSON.stringify(a)).not.toContain(st.secrets[1]);
    expect(JSON.stringify(b)).not.toContain(st.secrets[0]);
    expect(JSON.stringify(db.views.get(`${matchId}:0`))).not.toContain(st.secrets[1]);
    expect(a.seedRevealed).toBeNull();
    expect(a.seedHash).toBe(await defaultDeps.sha256Hex(db.states.get(matchId)!.seed));
    expect(await code(judge.getMyView("cris", matchId))).toBe("not_a_player");
  });

  it("valida vez, versão (clique duplo) e lance ilegal", async () => {
    const { matchId, first, second } = await newMatch();
    expect(await code(judge.submitMove(second, { matchId, version: 0, move: { cell: 0 } }))).toBe("not_your_turn");
    expect(await code(judge.submitMove(first, { matchId, version: 0, move: { cell: 99 } }))).toBe("illegal_move");
    const s = await judge.submitMove(first, { matchId, version: 0, move: { cell: 4 } });
    expect(s.version).toBe(1);
    expect(await code(judge.submitMove(first, { matchId, version: 0, move: { cell: 0 } }))).toBe("stale_version");
    expect(await code(judge.submitMove(second, { matchId, version: 1, move: { cell: 4 } }))).toBe("illegal_move");
    expect(db.moves.filter((m) => m.matchId === matchId)).toHaveLength(1);
  });

  it("dois lances simultâneos com a mesma versão: só um vale", async () => {
    const { matchId, first } = await newMatch();
    const r = await Promise.allSettled([
      judge.submitMove(first, { matchId, version: 0, move: { cell: 0 } }),
      judge.submitMove(first, { matchId, version: 0, move: { cell: 1 } }),
    ]);
    expect(r.filter((x) => x.status === "fulfilled")).toHaveLength(1);
  });

  it("fim de partida: rating, revela a semente e finaliza uma vez só", async () => {
    const { matchId, first, second } = await newMatch();
    let v = 0;
    for (const [p, cell] of [[first, 0], [second, 3], [first, 1], [second, 4], [first, 2]] as const) {
      v = (await judge.submitMove(p, { matchId, version: v, move: { cell } })).version;
    }
    const s = await judge.getMyView(first, matchId);
    expect(s.status).toBe("finished");
    expect(s.result?.winner).toBe(0);
    expect(s.ratingDelta).toBeGreaterThan(0);
    expect(s.seedRevealed).toBe(db.states.get(matchId)!.seed);
    expect(db.finalized).toHaveLength(1);
    expect(db.finalized[0]!.points).toEqual([3, 0]);
    expect((await judge.getMyView(second, matchId)).ratingDelta).toBeLessThan(0);
  });

  it("tempo esgotado: o juiz aplica quando alguém reivindica", async () => {
    const { matchId, first, second } = await newMatch();
    expect(await code(judge.claimTimeout(second, matchId))).toBe("not_timed_out");
    now += 5 * 60_000 + 5_000;
    await judge.heartbeat(second, matchId);
    const s = await judge.claimTimeout(second, matchId);
    expect(s.status).toBe("finished");
    expect(s.result).toMatchObject({ winner: 1, reason: "timeout" });
    expect(await code(judge.submitMove(first, { matchId, version: s.version, move: { cell: 0 } }))).toBe("match_over");
  });

  it("abandono: adversário sem sinal de vida por mais de 60 s perde", async () => {
    const { matchId, first, second } = await newMatch();
    await judge.submitMove(first, { matchId, version: 0, move: { cell: 0 } });
    now += 30_000;
    await judge.heartbeat(first, matchId);
    expect(await code(judge.claimTimeout(first, matchId))).toBe("not_timed_out");
    now += 40_000;
    await judge.heartbeat(first, matchId);
    const s = await judge.claimTimeout(first, matchId);
    expect(s.result).toMatchObject({ winner: 0, reason: "disconnect" });
    expect(db.finalized[0]!.result).toBe("abandon_p2");
    void second;
  });

  it("desistência e revanche (os dois precisam pedir, lados trocados)", async () => {
    const { matchId, first, second } = await newMatch();
    await judge.resign(first, matchId);
    expect((await judge.getMyView(second, matchId)).result).toMatchObject({ winner: 1, reason: "resign" });
    expect(await judge.offerRematch(first, matchId)).toBeNull();
    const r = await judge.offerRematch(second, matchId);
    expect(r?.matchId).toBeTruthy();
    const m2 = db.matches.get(r!.matchId)!;
    expect(m2.player1Id).toBe(second);
    expect(await judge.offerRematch(first, matchId)).toEqual(r);
  });

  it("anti-farm: depois de 3 partidas no dia contra o mesmo, não vale rating", async () => {
    for (let i = 0; i < 4; i++) {
      const { matchId, first } = await newMatch();
      await judge.resign(first, matchId);
    }
    expect(db.finalized.map((f) => f.rated)).toEqual([true, true, true, false]);
    expect(db.finalized[3]!.points).toEqual([0, 0]);
  });

  it("fila: pareia dois jogadores, nunca consigo mesmo nem bloqueados", async () => {
    expect((await judge.joinQueue("ana", "damas")).status).toBe("searching");
    expect((await judge.pollQueue("ana")).status).toBe("searching");
    db.block("cris", "ana");
    expect((await judge.joinQueue("cris", "damas")).status).toBe("searching");
    const b = await judge.joinQueue("bia", "damas");
    expect(b.status).toBe("matched");
    expect((await judge.pollQueue("ana")).matchId).toBe(b.matchId);
    expect((await judge.pollQueue("cris")).status).toBe("searching");
    const m = db.matches.get(b.matchId!)!;
    expect([m.player1Id, m.player2Id].sort()).toEqual(["ana", "bia"]);
    // quem já está em partida volta para ela
    expect((await judge.joinQueue("ana", "damas")).matchId).toBe(b.matchId);
    expect((await judge.leaveQueue("cris")).status).toBe("idle");
  });

  it("desafio por link: cria, aceita uma vez, bloqueia o próprio e faixa etária", async () => {
    const { code: c } = await judge.createChallenge("ana", "damas");
    expect(c).toMatch(/^[A-HJ-NP-Z2-9]{8}$/);
    expect(await code(judge.acceptChallenge("ana", c))).toBe("challenge_own");
    db.addPlayer("adulto", { isAdult: true });
    expect(await code(judge.acceptChallenge("adulto", c))).toBe("age_bracket");
    const { matchId } = await judge.acceptChallenge("bia", c);
    expect(db.matches.get(matchId)!.mode).toBe("friend");
    expect((await judge.acceptChallenge("bia", c)).matchId).toBe(matchId);
    expect(await code(judge.acceptChallenge("cris", c))).toBe("challenge_unavailable");
    expect((await judge.getChallenge("ana", c)).matchId).toBe(matchId);
  });

  it("contra o computador: o dono joga pelos dois assentos e não vale rating", async () => {
    const { matchId } = await judge.startBotMatch("ana", "damas", "medio");
    expect(await code(judge.submitMove("bia", { matchId, version: 0, move: { cell: 0 } }))).toBe("not_a_player");
    let v = (await judge.submitMove("ana", { matchId, version: 0, move: { cell: 0 } })).version;
    v = (await judge.submitMove("ana", { matchId, version: v, move: { cell: 3 }, seat: 1 })).version;
    await judge.resign("ana", matchId);
    expect(db.finalized[0]!.rated).toBe(false);
    expect(db.finalized[0]!.countStats).toBe(false);
  });

  it("conta indisponível não entra na fila", async () => {
    db.addPlayer("ban", { eligible: false });
    expect(await code(judge.joinQueue("ban", "damas"))).toBe("account_unavailable");
  });
});
