import { useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useQuery, useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { QRCodeSVG } from "qrcode.react";
import { CheckCircle, ArrowRight, ShieldCheck, CaretDoubleRight } from "@phosphor-icons/react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { usePlayer } from "@/hooks/use-player";
import { useAuth } from "@/hooks/use-auth";
import { schoolOptions, type School } from "@/lib/classwars-data";
import { classLabel, validName, publicName, ageAt } from "@/lib/classwars-rules";
import { PublicHeader } from "@/components/layout/layout";
import { Avatar, SchoolCrest } from "@/components/brand/brand";
import { AvatarPicker, Button, Celebration, Field, Sheet, copyCode } from "./ui";
import { SchoolSearch, ChoiceGroup } from "./school-search";
export function Onboarding() {
  const { t } = useTranslation();
  const p = usePlayer();
  const { refresh } = useAuth();
  const query = useQueryClient();
  const navigate = useNavigate();
  const [step, setStepRaw] = useState(p.onboarding_step ?? 1);
  // direção da troca de etapa: +1 avança (desliza para a esquerda), -1 volta
  const dir = useRef(1);
  const reduced = useReducedMotion();
  const setStep = (n: number) => {
    dir.current = n >= step ? 1 : -1;
    setStepRaw(n);
  };
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [blocked, setBlocked] = useState(false);
  const [name, setName] = useState(p.full_name ?? "");
  const birth = p.birth_date?.split("-") ?? [];
  const [day, setDay] = useState(birth[2] ?? "");
  const [month, setMonth] = useState(birth[1] ?? "");
  const [year, setYear] = useState(birth[0] ?? "");
  const [phone, setPhone] = useState((p.phone ?? "").replace(/^\+55/, ""));
  const [countryDial, setCountryDial] = useState("+55");
  const [state, setState] = useState(p.state_code ?? "");
  const [city, setCity] = useState(p.city_id ?? "");
  const [cityQuery, setCityQuery] = useState("");
  const [school, setSchool] = useState<School | null>(null);
  const [grade, setGrade] = useState(p.grade ?? "");
  const [letter, setLetter] = useState(p.class_letter ?? "");
  const [shift, setShift] = useState(p.shift ?? "");
  const [avatar, setAvatar] = useState(p.avatar_id ?? "avatar-01");
  const [suggest, setSuggest] = useState(false);
  const [suggestion, setSuggestion] = useState("");
  const [network, setNetwork] = useState("publica");
  const [neighborhood, setNeighborhood] = useState("");
  const reference = useSuspenseQuery({
    queryKey: ["reference"],
    queryFn: async () => {
      const states = await supabase.from("states").select("*").order("name");
      if (states.error) throw states.error;
      return { states: states.data };
    },
  }).data;
  // Cidades só do estado escolhido: com os 5.570 municípios o Supabase cortaria em 1.000 linhas.
  // O maior estado (MG) tem 853, então cabe numa consulta.
  const citiesQuery = useQuery({
    queryKey: ["cities", state],
    enabled: !!state,
    staleTime: 3_600_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("cities")
        .select("id,name,state_code")
        .eq("state_code", state)
        .order("name")
        .range(0, 1999);
      if (error) throw error;
      return data;
    },
  });
  const fold = (v: string) =>
    v
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase("pt-BR");
  const cityMatches = (citiesQuery.data ?? []).filter((c) =>
    fold(c.name).includes(fold(cityQuery)),
  );
  const currentSchool = useSuspenseQuery(schoolOptions(p.school_id)).data;
  const selectedSchool = school ?? currentSchool;
  async function save(fields: Json, next = true) {
    setBusy(true);
    setError("");
    try {
      const { data, error } = await supabase.rpc("save_onboarding", { step, fields });
      if (error) throw error;
      if (data && typeof data === "object" && !Array.isArray(data) && data["blocked"]) {
        setBlocked(true);
        await supabase.auth.signOut();
        return;
      }
      await query.invalidateQueries({ queryKey: ["profile"] });
      await refresh();
      if (step === 8) {
        setDone(true);
        await new Promise((r) => setTimeout(r, 2200));
        await navigate({ to: "/inicio" });
      } else if (next) setStep(step + 1);
    } catch {
      setError(t("common.error"));
    } finally {
      setBusy(false);
    }
  }
  function submit() {
    setError("");
    let fields: Json = {};
    switch (step) {
      case 1:
        if (!validName(name)) {
          setError(t("onboarding.nameError"));
          return;
        }
        fields = { full_name: name };
        break;
      case 2: {
        const birthDate = `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
        const d = new Date(`${birthDate}T12:00:00`);
        const age = ageAt(birthDate);
        if (
          !/^\d{4}$/.test(year) ||
          Number.isNaN(d.getTime()) ||
          d.getDate() !== Number(day) ||
          d.getMonth() + 1 !== Number(month) ||
          age < 0 ||
          age > 100
        ) {
          setError(t("onboarding.birthError"));
          return;
        }
        fields = { birth_date: birthDate };
        break;
      }
      case 3: {
        const num = countryDial + phone.replace(/\D/g, "");
        if (
          !/^\+[1-9]\d{7,14}$/.test(num) ||
          (countryDial === "+55" && phone.replace(/\D/g, "").length !== 11)
        ) {
          setError(t("onboarding.phoneError"));
          return;
        }
        fields = { phone: num };
        break;
      }
      case 4:
        if (!city || !state) {
          setError(t("onboarding.selectError"));
          return;
        }
        fields = { state_code: state, city_id: city };
        break;
      case 5:
        if (!selectedSchool) {
          setError(t("onboarding.selectError"));
          return;
        }
        fields = { school_id: selectedSchool.id };
        break;
      case 6:
        if (!grade || !letter || !shift) {
          setError(t("onboarding.selectError"));
          return;
        }
        fields = { grade, class_letter: letter, shift };
        break;
      case 7:
        fields = { avatar_id: avatar };
        break;
      case 8:
        break;
    }
    void save(fields);
  }
  return (
    <>
      <PublicHeader />
      <main className="onboarding">
        {blocked ? (
          <div className="stack">
            <ShieldCheck size={60} />
            <h1>{t("auth.blocked")}</h1>
            <Button onClick={() => void navigate({ to: "/" })}>{t("nav.home")}</Button>
          </div>
        ) : done ? (
          <Celebration title={t("design.enrolled")} subtitle={t("design.enrolledCopy")} />
        ) : (
          <>
            <div className="between">
              <span className="label">{t("onboarding.step", { step })}</span>
              <span className="mono help">
                <span className="pg-step-num" key={step}>
                  {String(step).padStart(2, "0")}
                </span>{" "}
                / 08
              </span>
            </div>
            <div
              className="pg-steps"
              role="progressbar"
              aria-label={t("pages.stepOf", { step })}
              aria-valuemin={1}
              aria-valuemax={8}
              aria-valuenow={step}
              style={{ ["--step" as string]: step }}
            >
              <span className="pg-runner" aria-hidden="true">
                <CaretDoubleRight size={12} weight="bold" />
              </span>
              {Array.from({ length: 8 }, (_, i) => (
                <i
                  key={i}
                  data-on={i < step ? "1" : undefined}
                  data-current={i === step - 1 ? "1" : undefined}
                />
              ))}
            </div>
            <AnimatePresence mode="wait" initial={false} custom={dir.current}>
              <motion.div
                key={step}
                custom={dir.current}
                initial={reduced ? { opacity: 0 } : { opacity: 0, x: dir.current * 70 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, x: dir.current * -70 }}
                transition={
                  reduced ? { duration: 0.1 } : { type: "spring", stiffness: 420, damping: 34 }
                }
              >
                <h1 className="pg-step-title">{t(`onboarding.titles.${step - 1}`)}</h1>
                <div className="stack">
                  {step === 1 && (
                    <>
                      <Field label={t("onboarding.name")} help={t("onboarding.nameHelp")}>
                        <input
                          autoComplete="name"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          maxLength={80}
                        />
                      </Field>
                      {validName(name) && (
                        <span className="pg-valid">
                          <CheckCircle size={18} weight="fill" />
                          {t("pages.nameOk")}
                        </span>
                      )}
                      <div className="notice pg-preview" key={publicName(name)}>
                        {t("onboarding.preview", { name: publicName(name) })}
                      </div>
                    </>
                  )}
                  {step === 2 && (
                    <>
                      <div className="birth-grid">
                        <Field label={t("onboarding.day")}>
                          <input
                            inputMode="numeric"
                            value={day}
                            maxLength={2}
                            onChange={(e) => setDay(e.target.value.replace(/\D/g, ""))}
                          />
                        </Field>
                        <Field label={t("onboarding.month")}>
                          <input
                            inputMode="numeric"
                            value={month}
                            maxLength={2}
                            onChange={(e) => setMonth(e.target.value.replace(/\D/g, ""))}
                          />
                        </Field>
                        <Field label={t("onboarding.year")}>
                          <input
                            inputMode="numeric"
                            value={year}
                            maxLength={4}
                            onChange={(e) => setYear(e.target.value.replace(/\D/g, ""))}
                          />
                        </Field>
                      </div>
                      <p className="help">{t("onboarding.birthHelp")}</p>
                    </>
                  )}
                  {step === 3 && (
                    <>
                      <ChoiceGroup
                        label={t("common.country")}
                        values={[
                          { value: "+55", label: "BR +55" },
                          { value: "+1", label: "US +1" },
                          { value: "+351", label: "PT +351" },
                        ]}
                        value={countryDial}
                        onChange={setCountryDial}
                      />
                      <Field label={t("onboarding.phone")} help={t("onboarding.phoneHelp")}>
                        <input
                          type="tel"
                          autoComplete="tel-national"
                          value={phone}
                          onChange={(e) => {
                            const digits = e.target.value.replace(/\D/g, "").slice(0, 14);
                            setPhone(
                              countryDial === "+55"
                                ? digits.replace(/^(\d{2})(\d{5})(\d{0,4})$/, "($1) $2-$3")
                                : digits,
                            );
                          }}
                        />
                      </Field>
                    </>
                  )}
                  {step === 4 && (
                    <>
                      <p className="help">
                        {t("common.country")}: {t("common.brazil")}
                      </p>
                      <ChoiceGroup
                        label={t("common.state")}
                        values={reference.states.map((s) => ({ value: s.code, label: s.code }))}
                        value={state}
                        onChange={(v) => {
                          setState(v);
                          setCity("");
                        }}
                      />
                      {state && (
                        <>
                          <Field label={t("onboarding.citySearch")}>
                            <input
                              value={cityQuery}
                              onChange={(e) => setCityQuery(e.target.value)}
                            />
                          </Field>
                          <ChoiceGroup
                            label={t("common.city")}
                            values={[
                              // mostra no máximo 40 opções; a cidade já escolhida sempre aparece
                              ...cityMatches.filter((c) => c.id === city),
                              ...cityMatches.filter((c) => c.id !== city).slice(0, 40),
                            ].map((c) => ({ value: c.id, label: c.name }))}
                            value={city}
                            onChange={setCity}
                          />
                        </>
                      )}
                      {state && citiesQuery.isLoading && (
                        <p className="help">{t("common.loading")}</p>
                      )}
                      {state && cityMatches.length > 41 && (
                        <p className="help">{t("onboarding.cityTypeMore")}</p>
                      )}
                    </>
                  )}
                  {step === 5 && (
                    <>
                      <SchoolSearch
                        cityId={city || p.city_id}
                        stateCode={state || p.state_code}
                        selectedId={selectedSchool?.id ?? null}
                        onSelect={setSchool}
                        onMissing={() => setSuggest(true)}
                      />
                      {selectedSchool && (
                        <div className="card flex">
                          <SchoolCrest
                            id={selectedSchool.id}
                            name={selectedSchool.name}
                            size={75}
                          />
                          <div>
                            <h3>{selectedSchool.name}</h3>
                            {!selectedSchool.approved && (
                              <p className="help">{t("common.pending")}</p>
                            )}
                          </div>
                        </div>
                      )}
                      <div className="notice">{t("onboarding.schoolLock")}</div>
                      <button className="ghost" onClick={() => setSuggest(true)}>
                        {t("onboarding.missingSchool")}
                      </button>
                    </>
                  )}
                  {step === 6 && (
                    <>
                      <ChoiceGroup
                        label={t("onboarding.grade")}
                        values={["6EF", "7EF", "8EF", "9EF", "1EM", "2EM", "3EM"].map((v) => ({
                          value: v,
                          label: t(`onboarding.grades.${v}`),
                        }))}
                        value={grade}
                        onChange={setGrade}
                      />
                      <ChoiceGroup
                        label={t("onboarding.class")}
                        values={[
                          // A–T (20 turmas); "U" fica reservado para "turma única" (o banco aceita só uma letra)
                          ...Array.from({ length: 20 }, (_, i) => ({
                            value: String.fromCharCode(65 + i),
                            label: String.fromCharCode(65 + i),
                          })),
                          { value: "U", label: t("onboarding.unique") },
                        ]}
                        value={letter}
                        onChange={setLetter}
                      />
                      <ChoiceGroup
                        label={t("onboarding.shift")}
                        values={["manha", "tarde", "noite", "integral"].map((v) => ({
                          value: v,
                          label: t(`onboarding.shifts.${v}`),
                        }))}
                        value={shift}
                        onChange={setShift}
                      />
                      <div className="flex">
                        <SchoolCrest
                          id={selectedSchool?.id ?? p.id}
                          name={selectedSchool?.name ?? ""}
                          size={70}
                          variant="class"
                          classLabel={classLabel(grade, letter)}
                        />
                        <p className="help">{selectedSchool?.name}</p>
                      </div>
                    </>
                  )}
                  {step === 7 && (
                    <>
                      <AvatarPicker value={avatar} onChange={setAvatar} />
                      <div className="card player-top pg-avatar-preview" key={avatar}>
                        <Avatar id={avatar} name={p.public_name ?? ""} size={64} />
                        <div>
                          <h3>{p.public_name}</h3>
                          <p className="help">
                            {selectedSchool?.short_name} · {classLabel(p.grade, p.class_letter)}
                          </p>
                        </div>
                      </div>
                    </>
                  )}
                  {step === 8 && (
                    <>
                      <div className="card player-card pg-final-card">
                        <Avatar
                          id={p.avatar_id}
                          name={p.public_name ?? ""}
                          size={96}
                          schoolId={p.school_id}
                          schoolName={selectedSchool?.name ?? null}
                        />
                        <h2>{p.public_name}</h2>
                        <div
                          className="flex"
                          style={{ justifyContent: "center", margin: "16px 0" }}
                        >
                          <SchoolCrest
                            id={p.school_id ?? p.id}
                            name={selectedSchool?.name ?? ""}
                            size={36}
                          />
                          <span>
                            {selectedSchool?.name}
                            <br />
                            {classLabel(p.grade, p.class_letter)} ·{" "}
                            {t(`onboarding.shifts.${p.shift}`)}
                          </span>
                        </div>
                        <p className="player-code">{p.user_code}</p>
                        <div>
                          <button
                            className="ghost"
                            onClick={() => void copyCode(p.user_code ?? "", t)}
                          >
                            {t("common.copy")}
                          </button>
                        </div>
                        <div className="qr">
                          <QRCodeSVG
                            value={`https://classwarsapp.com/u/${p.user_code_slug}`}
                            size={190}
                          />
                        </div>
                      </div>
                      <p className="muted">{t("onboarding.codeHelp")}</p>
                    </>
                  )}
                  {error && (
                    <p className="error-text" role="alert">
                      {error}
                    </p>
                  )}
                </div>
              </motion.div>
            </AnimatePresence>
            <footer>
              <button
                className="ghost"
                disabled={step === 1 || busy}
                onClick={() => {
                  setStep(step - 1);
                  setError("");
                }}
              >
                {t("common.back")}
              </button>
              <Button variant="primary" loading={busy} onClick={submit}>
                {t(step === 8 ? "onboarding.finish" : "common.continue")}
                <ArrowRight size={18} />
              </Button>
            </footer>
          </>
        )}
      </main>
      <Sheet open={suggest} onClose={() => setSuggest(false)} title={t("onboarding.suggestTitle")}>
        <div className="stack">
          <Field label={t("onboarding.schoolName")}>
            <input
              value={suggestion}
              onChange={(e) => setSuggestion(e.target.value)}
              maxLength={160}
            />
          </Field>
          <ChoiceGroup
            label={t("onboarding.network")}
            values={[
              { value: "publica", label: t("onboarding.public") },
              { value: "particular", label: t("onboarding.private") },
            ]}
            value={network}
            onChange={setNetwork}
          />
          <Field label={t("onboarding.neighborhood")}>
            <input value={neighborhood} onChange={(e) => setNeighborhood(e.target.value)} />
          </Field>
          <p className="help">{t("onboarding.pendingNote")}</p>
          <Button
            variant="primary"
            loading={busy}
            disabled={suggestion.trim().length < 3}
            onClick={async () => {
              await save({ suggestion_name: suggestion, network, neighborhood });
              setSuggest(false);
            }}
          >
            {t("onboarding.suggest")}
          </Button>
        </div>
      </Sheet>
    </>
  );
}
