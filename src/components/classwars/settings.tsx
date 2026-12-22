import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { SignOut, Trash, CheckCircle } from "@phosphor-icons/react";
import { usePlayer } from "@/hooks/use-player";
import { useAuth } from "@/hooks/use-auth";
import { schoolOptions, type School } from "@/lib/classwars-data";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { Avatar } from "@/components/brand/brand";
import { Button, ThemeSwitch, Toggle, Field, Sheet } from "./ui";
import { SchoolSearch, ChoiceGroup } from "./school-search";
import { canChangeClass, classLabel, formatPhone } from "@/lib/classwars-rules";
export function Settings() {
  const { t, i18n } = useTranslation();
  const p = usePlayer();
  const { user, refresh } = useAuth();
  const query = useQueryClient();
  const navigate = useNavigate();
  const school = useSuspenseQuery(schoolOptions(p.school_id)).data;
  const [edit, setEdit] = useState("");
  const [phone, setPhone] = useState(p.phone ?? "");
  const [avatar, setAvatar] = useState(p.avatar_id ?? "avatar-01");
  const [newSchool, setNewSchool] = useState<School | null>(null);
  const [grade, setGrade] = useState(p.grade ?? "");
  const [letter, setLetter] = useState(p.class_letter ?? "");
  const [shift, setShift] = useState(p.shift ?? "");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  async function save(fields: Json, close = false) {
    setBusy(true);
    try {
      const { error } = await supabase.rpc("update_settings", { fields });
      if (error) throw error;
      if (
        fields &&
        typeof fields === "object" &&
        !Array.isArray(fields) &&
        typeof fields["theme"] === "string"
      ) {
        localStorage.setItem("classwars-theme", fields["theme"]);
        document.documentElement.dataset["theme"] = fields["theme"];
      }
      await query.invalidateQueries({ queryKey: ["profile"] });
      await refresh();
      toast.success(t("common.saved"));
      if (close) setEdit("");
    } catch {
      toast.error(t("common.error"));
    } finally {
      setBusy(false);
    }
  }
  const notifications =
    p.notification_preferences &&
    typeof p.notification_preferences === "object" &&
    !Array.isArray(p.notification_preferences)
      ? p.notification_preferences
      : {};
  const schoolLocked = p.school_locked_until && new Date(p.school_locked_until) > new Date();
  const classLocked = p.class_changed_at && !canChangeClass(p.class_changed_at);
  return (
    <main className="app-main" style={{ maxWidth: 840 }}>
      <div className="page-title">
        <h1>{t("settings.title")}</h1>
      </div>
      <div className="card settings-list">
        <h3>{t("settings.appearance")}</h3>
        <div className="setting-row">
          <span>{t("settings.theme")}</span>
          <ThemeSwitch
            light={p.theme === "light"}
            onChange={() => void save({ theme: p.theme === "light" ? "dark" : "light" })}
          />
        </div>
        <h3>{t("settings.language")}</h3>
        <div className="setting-row">
          <span>{t("settings.language")}</span>
          <ChoiceGroup
            label=""
            values={[
              { value: "pt-BR", label: t("settings.pt") },
              { value: "en", label: t("settings.en") },
            ]}
            value={p.locale}
            onChange={(v) => void save({ locale: v })}
          />
        </div>
        <h3>{t("settings.privacy")}</h3>
        <div className="setting-row">
          <div>
            <span>{t("settings.hide")}</span>
            <p className="help">{p.public_name}</p>
          </div>
          <Toggle
            checked={p.hide_surname ?? false}
            label={t("settings.hide")}
            onChange={(v) => void save({ hide_surname: v })}
          />
        </div>
        <div className="setting-row">
          <span>{t("settings.requests")}</span>
          <ChoiceGroup
            label=""
            values={[
              { value: "everyone", label: t("settings.everyone") },
              { value: "nobody", label: t("settings.nobody") },
            ]}
            value={p.friend_requests_policy}
            onChange={(v) => void save({ friend_requests_policy: v })}
          />
        </div>
        <h3>{t("settings.account")}</h3>
        <div className="setting-row">
          <span>{t("settings.email")}</span>
          <span className="help" style={{ overflowWrap: "anywhere" }}>
            {user?.email}
          </span>
        </div>
        <div className="setting-row">
          <span>{t("onboarding.phone")}</span>
          <button className="ghost" onClick={() => setEdit("phone")}>
            {formatPhone(p.phone)}
          </button>
        </div>
        <div className="setting-row">
          <span>{t("onboarding.titles.6")}</span>
          <button className="ghost" onClick={() => setEdit("avatar")}>
            <Avatar id={p.avatar_id} name={p.public_name ?? ""} size={42} />
          </button>
        </div>
        <div className="setting-row">
          <div>
            <span>{school?.name}</span>
            <p className="help">
              {schoolLocked && p.school_locked_until
                ? t("settings.schoolUnlock", {
                    date: new Date(p.school_locked_until).toLocaleDateString("pt-BR"),
                  })
                : t("settings.schoolUnlockedNow")}
            </p>
          </div>
          {schoolLocked ? (
            <Link to="/suporte" className="ghost">
              {t("settings.requestChange")}
            </Link>
          ) : (
            <button className="ghost" onClick={() => setEdit("school")}>
              {t("settings.schoolChange")}
            </button>
          )}
        </div>
        <div className="setting-row">
          <div>
            <span>
              {classLabel(p.grade, p.class_letter)} · {t(`onboarding.shifts.${p.shift}`)}
            </span>
            <p className="help">{t("settings.classLock")}</p>
          </div>
          <button className="ghost" disabled={!!classLocked} onClick={() => setEdit("class")}>
            {t("settings.classChange")}
          </button>
        </div>
        <h3>{t("settings.notifications")}</h3>
        {["friends", "tournaments", "medals"].map((key) => (
          <div className="setting-row" key={key}>
            <span>{t(`settings.${key}Notify`)}</span>
            <Toggle
              label={t(`settings.${key}Notify`)}
              checked={notifications[key] !== false}
              onChange={(v) =>
                void save({ notification_preferences: { ...notifications, [key]: v } })
              }
            />
          </div>
        ))}
        <h3 style={{ color: "var(--danger)" }}>{t("settings.danger")}</h3>
        <div className="setting-row">
          <button
            className="ghost"
            onClick={async () => {
              await supabase.auth.signOut();
              query.clear();
              await refresh();
              await navigate({ to: "/entrar" });
            }}
          >
            <SignOut size={19} />
            {t("settings.logout")}
          </button>
          <Button variant="danger" onClick={() => setEdit("delete")}>
            <Trash size={19} />
            {t("settings.delete")}
          </Button>
        </div>
      </div>
      <Sheet
        open={!!edit}
        onClose={() => setEdit("")}
        title={t(
          edit === "delete"
            ? "settings.deleteTitle"
            : edit === "school"
              ? "settings.schoolChange"
              : edit === "class"
                ? "settings.classChange"
                : edit === "avatar"
                  ? "onboarding.titles.6"
                  : "onboarding.phone",
        )}
      >
        <div className="stack">
          {edit === "phone" && (
            <>
              <Field label={t("onboarding.phone")} help={t("onboarding.phoneHelp")}>
                <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
              </Field>
              <Button
                variant="primary"
                loading={busy}
                disabled={!/^\+[1-9]\d{7,14}$/.test(phone)}
                onClick={() => void save({ phone }, true)}
              >
                {t("common.save")}
              </Button>
            </>
          )}
          {edit === "avatar" && (
            <>
              <div className="avatar-grid">
                {Array.from({ length: 12 }, (_, i) => {
                  const id = `avatar-${String(i + 1).padStart(2, "0")}`;
                  return (
                    <button
                      className="avatar-choice"
                      key={id}
                      aria-pressed={id === avatar}
                      aria-label={t("common.avatar", { n: i + 1 })}
                      onClick={() => setAvatar(id)}
                    >
                      <img src={`/avatars/${id}.svg`} alt={t("common.avatar", { n: i + 1 })} />
                      {avatar === id && <CheckCircle className="check" size={22} weight="fill" />}
                    </button>
                  );
                })}
              </div>
              <Button
                variant="primary"
                loading={busy}
                onClick={() => void save({ avatar_id: avatar }, true)}
              >
                {t("common.save")}
              </Button>
            </>
          )}
          {edit === "school" && (
            <>
              <SchoolSearch global onSelect={setNewSchool} />
              {newSchool && <p>{newSchool.name}</p>}
              <div className="notice">{t("onboarding.schoolLock")}</div>
              <Button
                variant="primary"
                loading={busy}
                disabled={!newSchool}
                onClick={() => newSchool && void save({ school_id: newSchool.id }, true)}
              >
                {t("common.save")}
              </Button>
            </>
          )}
          {edit === "class" && (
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
              <Button
                variant="primary"
                loading={busy}
                onClick={() => void save({ grade, class_letter: letter, shift }, true)}
              >
                {t("common.save")}
              </Button>
            </>
          )}
          {edit === "delete" && (
            <>
              <p>{t("settings.deleteCopy")}</p>
              <Field label={t("settings.confirmation")}>
                <input value={confirmation} onChange={(e) => setConfirmation(e.target.value)} />
              </Field>
              <Button
                variant="danger"
                loading={busy}
                disabled={confirmation !== "APAGAR"}
                onClick={async () => {
                  setBusy(true);
                  const { error } = await supabase.rpc("delete_my_account", { confirmation });
                  if (error) {
                    toast.error(t("common.error"));
                    setBusy(false);
                    return;
                  }
                  await supabase.auth.signOut();
                  query.clear();
                  await refresh();
                  await navigate({ to: "/" });
                }}
              >
                {t("settings.delete")}
              </Button>
            </>
          )}
        </div>
      </Sheet>
    </main>
  );
}
