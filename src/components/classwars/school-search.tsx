import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { MagnifyingGlass } from "@phosphor-icons/react";
import { SchoolCrest } from "@/components/brand/brand";
import { Field, Toggle } from "./ui";
import { supabase } from "@/integrations/supabase/client";
import type { School } from "@/lib/classwars-data";
export function SchoolSearch({
  cityId,
  stateCode,
  onSelect,
  selectedId = null,
  global = false,
}: {
  cityId?: string | null;
  stateCode?: string | null;
  onSelect: (school: School) => void;
  selectedId?: string | null;
  global?: boolean;
}) {
  const { t } = useTranslation();
  const [q, setQ] = useState("");
  const [debounced, setDebounced] = useState("");
  const [whole, setWhole] = useState(global);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(q.trim()), 250);
    return () => clearTimeout(timer);
  }, [q]);
  const { data, isFetching, error } = useQuery({
    queryKey: ["school-search", debounced, cityId, stateCode, whole],
    enabled: debounced.length >= 3,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("search_schools", {
        query: debounced,
        ...(!whole && cityId ? {city:cityId} : {}),
        ...(stateCode ? {state:stateCode} : {}),
      });
      if (error) throw error;
      return data;
    },
  });
  return (
    <div className="stack">
      <Field label={t("onboarding.schoolSearch")}>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t("onboarding.schoolSearch")}
        />
      </Field>
      {!global && (
        <div className="between">
          <span className="help">{t("onboarding.wholeState")}</span>
          <Toggle checked={whole} onChange={setWhole} label={t("onboarding.wholeState")} />
        </div>
      )}
      {isFetching && <div className="skeleton" />}
      {error && <p className="error-text">{t("common.error")}</p>}
      {data && data.length === 0 && <p className="help">{t("common.noResults")}</p>}
      {!!data?.length && (
        <div className="result-list">
          {data.map((s) => {
            const idx = s.name.toLocaleLowerCase().indexOf(debounced.toLocaleLowerCase());
            return (
              <button
                type="button"
                key={s.id}
                className="result"
                aria-pressed={s.id === selectedId}
                onClick={() => onSelect(s)}
              >
                <SchoolCrest id={s.id} name={s.name} size={36} />
                <span>
                  <strong>
                    {idx < 0 ? (
                      s.name
                    ) : (
                      <>
                        {s.name.slice(0, idx)}
                        <mark>{s.name.slice(idx, idx + debounced.length)}</mark>
                        {s.name.slice(idx + debounced.length)}
                      </>
                    )}
                  </strong>
                  <span className="help" style={{ display: "block" }}>
                    {s.state_code} ·{" "}
                    {s.network === "publica" ? t("onboarding.public") : t("onboarding.private")}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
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
