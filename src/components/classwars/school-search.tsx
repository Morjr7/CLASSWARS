import { useState, useEffect, useId, useRef, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { MagnifyingGlass, PlusCircle } from "@phosphor-icons/react";
import { SchoolCrest } from "@/components/brand/brand";
import { Field, Toggle } from "./ui";
import { supabase } from "@/integrations/supabase/client";
import type { School } from "@/lib/classwars-data";

/** Igual ao public.normalize_search do banco: minúsculas, sem acento, sem pontuação. */
export function normalizeSearch(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Trechos do nome que batem com as palavras buscadas (ignorando acento e caixa). */
export function highlightRanges(name: string, query: string): [number, number][] {
  const words = normalizeSearch(query)
    .split(" ")
    .filter((w) => w.length >= 2);
  if (!words.length) return [];
  // Normaliza letra a letra para manter as posições do texto original.
  const map: number[] = [];
  let norm = "";
  for (let i = 0; i < name.length; i++) {
    const c = name[i]!.normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
    const piece = /[a-z0-9]/.test(c) ? c : " ";
    for (const ch of piece) {
      norm += ch;
      map.push(i);
    }
  }
  const ranges: [number, number][] = [];
  for (const w of words) {
    let from = 0;
    for (;;) {
      const at = norm.indexOf(w, from);
      if (at < 0) break;
      ranges.push([map[at]!, map[at + w.length - 1]! + 1]);
      from = at + w.length;
    }
  }
  ranges.sort((a, b) => a[0] - b[0]);
  const merged: [number, number][] = [];
  for (const r of ranges) {
    const last = merged[merged.length - 1];
    if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]);
    else merged.push([r[0], r[1]]);
  }
  return merged;
}

function Highlight({ text, query }: { text: string; query: string }) {
  const ranges = highlightRanges(text, query);
  if (!ranges.length) return <>{text}</>;
  const out: ReactNode[] = [];
  let pos = 0;
  ranges.forEach(([a, b], i) => {
    if (a > pos) out.push(text.slice(pos, a));
    out.push(<mark key={i}>{text.slice(a, b)}</mark>);
    pos = b;
  });
  if (pos < text.length) out.push(text.slice(pos));
  return <>{out}</>;
}

type Result = School & { city_name?: string | null };

export function SchoolSearch({
  cityId,
  stateCode,
  onSelect,
  selectedId = null,
  global = false,
  onMissing,
}: {
  cityId?: string | null;
  stateCode?: string | null;
  onSelect: (school: School) => void;
  selectedId?: string | null;
  global?: boolean;
  /** Botão "não achei minha escola" no estado vazio (abre a sugestão). */
  onMissing?: () => void;
}) {
  const { t } = useTranslation();
  const reduced = useReducedMotion();
  const listId = useId();
  const listRef = useRef<HTMLDivElement>(null);
  const [q, setQ] = useState("");
  const [debounced, setDebounced] = useState("");
  const [whole, setWhole] = useState(global);
  const [active, setActive] = useState(-1);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(q.trim()), 250);
    return () => clearTimeout(timer);
  }, [q]);
  const isCode = /^\d{8}$/.test(debounced);
  const { data, isFetching, error } = useQuery({
    queryKey: ["school-search", debounced, cityId, stateCode, whole],
    enabled: normalizeSearch(debounced).length >= 3 || isCode,
    staleTime: 60_000,
    queryFn: async (): Promise<Result[]> => {
      const { data, error } = await supabase.rpc("search_schools", {
        query: debounced,
        ...(!whole && cityId ? { city: cityId } : {}),
        ...(stateCode ? { state: stateCode } : {}),
      });
      if (error) throw error;
      const ids = [...new Set(data.map((s) => s.city_id).filter((c): c is string => !!c))];
      if (!ids.length) return data;
      const cities = await supabase.from("cities").select("id,name").in("id", ids);
      const names = new Map((cities.data ?? []).map((c) => [c.id, c.name]));
      return data.map((s) => ({
        ...s,
        city_name: s.city_id ? (names.get(s.city_id) ?? null) : null,
      }));
    },
  });
  useEffect(() => setActive(-1), [data]);
  useEffect(() => {
    if (active < 0) return;
    listRef.current
      ?.querySelectorAll<HTMLElement>("[role=option]")
      [active]?.scrollIntoView({ block: "nearest" });
  }, [active]);
  const results = data ?? [];
  const tooShort = q.trim().length > 0 && normalizeSearch(q).length < 3 && !/^\d+$/.test(q.trim());

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!results.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => (a + 1) % results.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => (a <= 0 ? results.length - 1 : a - 1));
    } else if (e.key === "Enter" && active >= 0) {
      e.preventDefault();
      const s = results[active];
      if (s) onSelect(s);
    } else if (e.key === "Escape") {
      setActive(-1);
    }
  }

  return (
    <div className="stack">
      <Field label={t("onboarding.schoolSearch")}>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={t("escolas.search.placeholder")}
          role="combobox"
          aria-expanded={results.length > 0}
          aria-controls={listId}
          aria-autocomplete="list"
          {...(active >= 0 && results[active]
            ? { "aria-activedescendant": `${listId}-${results[active].id}` }
            : {})}
          autoComplete="off"
          spellCheck={false}
        />
      </Field>
      {!global && (
        <div className="between">
          <span className="help">{t("onboarding.wholeState")}</span>
          <Toggle checked={whole} onChange={setWhole} label={t("onboarding.wholeState")} />
        </div>
      )}
      {tooShort && <p className="help">{t("escolas.search.tooShort")}</p>}
      {isFetching && <div className="skeleton" />}
      {error && <p className="error-text">{t("common.error")}</p>}
      {data && data.length === 0 && !isFetching && (
        <div className="notice stack" style={{ gap: 8 }}>
          <p>{t("escolas.search.empty", { query: debounced })}</p>
          {!global && !whole && cityId && <p className="help">{t("escolas.search.tryState")}</p>}
          {onMissing && (
            <button type="button" className="ghost" onClick={onMissing}>
              <PlusCircle size={18} /> {t("escolas.search.missing")}
            </button>
          )}
        </div>
      )}
      {!!results.length && (
        <div
          className="result-list"
          role="listbox"
          id={listId}
          ref={listRef}
          aria-label={t("onboarding.schoolSearch")}
        >
          <AnimatePresence initial={false}>
            {results.map((s, i) => (
              <motion.button
                type="button"
                key={s.id}
                id={`${listId}-${s.id}`}
                role="option"
                aria-selected={s.id === selectedId}
                aria-pressed={s.id === selectedId}
                className="result"
                {...(i === active
                  ? {
                      "data-active": true,
                      style: { outline: "2px solid var(--lime)", outlineOffset: -2 },
                    }
                  : {})}
                onMouseEnter={() => setActive(i)}
                onClick={() => onSelect(s)}
                {...(reduced
                  ? {}
                  : {
                      initial: { opacity: 0, y: 8 },
                      animate: { opacity: 1, y: 0 },
                      transition: {
                        type: "spring",
                        stiffness: 500,
                        damping: 34,
                        delay: Math.min(i, 8) * 0.025,
                      },
                      whileTap: { scale: 0.97 },
                    })}
              >
                <SchoolCrest id={s.id} name={s.name} size={36} />
                <span>
                  <strong>
                    <Highlight text={s.name} query={debounced} />
                  </strong>
                  <span className="help" style={{ display: "block" }}>
                    {[s.city_name, s.state_code].filter(Boolean).join(" · ")}
                    {s.neighborhood ? ` · ${s.neighborhood}` : ""} ·{" "}
                    {s.dependency
                      ? t(`escolas.network.${s.dependency}`)
                      : s.network === "publica"
                        ? t("onboarding.public")
                        : t("onboarding.private")}
                    {s.inep_code ? <span className="mono"> · INEP {s.inep_code}</span> : null}
                  </span>
                </span>
              </motion.button>
            ))}
          </AnimatePresence>
        </div>
      )}
      {!q && (
        <p className="help">
          <MagnifyingGlass size={14} /> {t("escolas.search.hint")}
        </p>
      )}
    </div>
  );
}
export function ChoiceGroup({
  values,
  value,
  onChange,
  label,
}: {
  values: { value: string; label: string }[];
  value: string | null;
  onChange: (v: string) => void;
  label: string;
}) {
  return (
    <div className="stack" style={{ gap: 10 }}>
      <p className="help">{label}</p>
      <div className="choice-grid" role="group" aria-label={label}>
        {values.map((v) => (
          <button
            type="button"
            key={v.value}
            className="choice"
            aria-pressed={v.value === value}
            onClick={() => onChange(v.value)}
          >
            {v.label}
          </button>
        ))}
      </div>
    </div>
  );
}
