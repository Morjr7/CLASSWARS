import { describe, expect, it } from "vitest";
import { RpcError, dailySeries, errorKey, filterInbox, greetingKey, groupByDay, inboxTab, isMissingFunction, normalizeUserCode, reportRisk, type InboxItem } from "./api";
import { highlightRanges, normalizeSearch } from "@/components/classwars/school-search";

describe("normalizeUserCode", () => {
  it("aceita o código digitado de qualquer jeito", () => {
    expect(normalizeUserCode("lucas #4821")).toBe("LUCAS#4821");
    expect(normalizeUserCode("LUCAS4821")).toBe("LUCAS#4821");
    expect(normalizeUserCode("Joao#0001")).toBe("JOAO#0001");
  });
});

describe("reportRisk", () => {
  it("grave ou muitas contas distintas = alto", () => {
    expect(reportRisk({ grave: true, weighted: 0.25, reporters: 1 })).toBe("high");
    expect(reportRisk({ grave: false, weighted: 3, reporters: 3 })).toBe("high");
  });
  it("várias contas novas não viram risco alto (denúncia em massa)", () => {
    expect(reportRisk({ grave: false, weighted: 1.25, reporters: 5 })).toBe("medium");
    expect(reportRisk({ grave: false, weighted: 0.5, reporters: 2 })).toBe("low");
  });
});

describe("errorKey", () => {
  it("traduz erros conhecidos do banco", () => {
    expect(errorKey("reason_required")).toBe("reason_required");
    expect(errorKey("permission denied")).toBe("generic");
  });
});

describe("busca de escolas", () => {
  it("normaliza como o banco", () => {
    expect(normalizeSearch("E.E. João  da Silva")).toBe("e e joao da silva");
  });
  it("destaca trechos ignorando acento e ordem", () => {
    const name = "Escola Estadual João da Silva";
    const r = highlightRanges(name, "silva joao");
    expect(r.map(([a, b]) => name.slice(a, b))).toEqual(["João", "Silva"]);
  });
  it("sem palavras válidas não destaca", () => {
    expect(highlightRanges("Escola", "a")).toEqual([]);
  });
});

const item = (o: Partial<InboxItem>): InboxItem => ({
  kind: "ticket", id: "x", created_at: "2026-12-22T10:00:00Z", title: null, body: null, status: "open", pending: true, grave: false,
  ref_id: null, user_name: null, user_code: null, target_name: null, target_code: null, read: false, ...o,
});

describe("caixa de entrada", () => {
  it("cada tipo abre na aba certa", () => {
    expect(inboxTab("ticket_reply")).toBe("suporte");
    expect(inboxTab("report")).toBe("denuncias");
    expect(inboxTab("suggestion")).toBe("escolas");
    expect(inboxTab("school_change")).toBe("trocas");
  });
  it("filtra não lidos, pendentes e suporte (com réplicas)", () => {
    const list = [item({ id: "a", read: true }), item({ id: "b", kind: "ticket_reply" }), item({ id: "c", kind: "report", pending: false })];
    expect(filterInbox(list, "unread").map((i) => i.id)).toEqual(["b", "c"]);
    expect(filterInbox(list, "pending").map((i) => i.id)).toEqual(["a", "b"]);
    expect(filterInbox(list, "ticket").map((i) => i.id)).toEqual(["a", "b"]);
  });
  it("agrupa por dia", () => {
    const now = new Date(2026, 11, 22, 12);
    const g = groupByDay([item({ created_at: new Date(2026, 11, 22, 9).toISOString() }), item({ created_at: new Date(2026, 11, 21, 9).toISOString() }), item({ created_at: new Date(2026, 11, 1).toISOString() })], now);
    expect(g.map((x) => x.day).slice(0, 2)).toEqual(["today", "yesterday"]);
    expect(g).toHaveLength(3);
  });
  it("erros novos do banco têm tradução", () => {
    expect(errorKey("school_reserved")).toBe("school_reserved");
    expect(errorKey("cannot_remove_self")).toBe("cannot_remove_self");
  });
});

describe("painel: banco faltando, gráficos e saudação", () => {
  it("reconhece função que ainda não existe", () => {
    expect(isMissingFunction(new RpcError("Could not find the function public.admin_inbox(_limit) in the schema cache", "PGRST202"))).toBe(true);
    expect(isMissingFunction(new Error("permission denied"))).toBe(false);
  });
  it("conta chegadas por dia, hoje por último", () => {
    const now = new Date(2026, 11, 22, 12);
    const at = (d: number) => ({ created_at: new Date(2026, 11, d, 9).toISOString() });
    expect(dailySeries([at(22), at(22), at(21), at(10)], 3, now)).toEqual([0, 1, 2]);
  });
  it("saudação pela hora", () => {
    expect(greetingKey(new Date(2026, 0, 1, 8))).toBe("morning");
    expect(greetingKey(new Date(2026, 0, 1, 3))).toBe("night");
  });
});
