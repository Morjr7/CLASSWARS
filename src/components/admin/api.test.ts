import { describe, expect, it } from "vitest";
import { errorKey, normalizeUserCode, reportRisk } from "./api";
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
