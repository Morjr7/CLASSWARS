import { useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { LockKey } from "@phosphor-icons/react";
import { usePlayer } from "@/hooks/use-player";
import { adminOptions, gameIds } from "@/lib/classwars-data";
import { SchoolCrest, Avatar, Medal, Chip } from "@/components/brand/brand";
import {
  Button,
  ProgressBar,
  ThemeSwitch,
  Tabs,
  Sheet,
  Empty,
  ScoreNumber,
  RankPosition,
  RatingDelta,
  Field,
} from "./ui";
export function DevComponents() {
  const { t } = useTranslation();
  const p = usePlayer();
  const admin = useSuspenseQuery(adminOptions(p.id)).data;
  const [light, setLight] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [tab, setTab] = useState("day");
  if (!admin)
    return (
      <main className="app-main">
        <Empty icon={<LockKey size={44} />}>{t("dev.forbidden")}</Empty>
      </main>
    );
  return (
    <main className="app-main stack">
      <h1>{t("dev.title")}</h1>
      <section className="card stack">
        <p className="label">{t("dev.theme")}</p>
        <ThemeSwitch
          light={light}
          onChange={() => {
            setLight(!light);
            document.documentElement.dataset["theme"] = light ? "dark" : "light";
          }}
        />
        <p className="label">{t("dev.progress")}</p>
        <div className="progress-labels">
          <span>{t("common.level", { level: 7 })}</span>
          <span>340/500 XP</span>
        </div>
        <ProgressBar value={340} max={500} />
        <ProgressBar variant="segmented" value={3} max={10} />
        <ProgressBar variant="indeterminate" />
        <span>{t("dev.reconnect")}</span>
        <ProgressBar variant="warning" value={42} max={60} />
        <ProgressBar variant="danger" value={8} max={60} />
        <div className="flex">
          <ScoreNumber value={128} />
          <RankPosition value={1} />
          <RankPosition value={2} />
          <RankPosition value={3} />
          <RatingDelta value={12} />
          <RatingDelta value={-8} />
        </div>
      </section>
      <section className="card stack">
        <p className="label">{t("dev.buttons")}</p>
        <div className="flex" style={{ flexWrap: "wrap" }}>
          <Button variant="primary">{t("common.continue")}</Button>
          <Button>{t("common.save")}</Button>
          <Button variant="danger">{t("settings.delete")}</Button>
          <Button disabled>{t("common.continue")}</Button>
          <Button loading>{t("common.loading")}</Button>
          <button className="ghost">{t("common.back")}</button>
        </div>
        <Field label={t("onboarding.name")} help={t("onboarding.nameHelp")}>
          <input />
        </Field>
        <Field label={t("onboarding.phone")} error={t("onboarding.phoneError")}>
          <input />
        </Field>
        <Button onClick={() => toast.success(t("common.saved"))}>{t("dev.toast")}</Button>
        <Button onClick={() => setSheet(true)}>{t("dev.sheet")}</Button>
      </section>
      <section className="card stack">
        <p className="label">{t("dev.tabs")}</p>
        <Tabs
          value={tab}
          onChange={setTab}
          label={t("common.season")}
          options={["day", "week", "month", "bimester", "semester", "year"].map((v) => ({
            value: v,
            label: t(`ranking.seasons.${v}`),
          }))}
        />
        <div className="flex" style={{ flexWrap: "wrap" }}>
          {gameIds.map((g) => (
            <Chip key={g} game={g} />
          ))}
        </div>
      </section>
      <section className="card">
        <p className="label">{t("dev.crests")}</p>
        <div className="flex" style={{ flexWrap: "wrap", marginTop: 22 }}>
          {Array.from({ length: 20 }, (_, i) => (
            <SchoolCrest
              key={i}
              id={`school-${i}`}
              name={`Escola Exemplo ${String.fromCharCode(65 + i)}`}
              size={64}
            />
          ))}
        </div>
        <SchoolCrest id="class" name="ClassWars" variant="class" size={80} classLabel="8B" />
      </section>
      <section className="card">
        <p className="label">{t("dev.avatars")}</p>
        <div className="flex" style={{ flexWrap: "wrap", marginTop: 22 }}>
          {Array.from({ length: 12 }, (_, i) => (
            <Avatar
              key={i}
              id={`avatar-${String(i + 1).padStart(2, "0")}`}
              name={t("common.avatar", { n: i + 1 })}
              size={64}
            />
          ))}
        </div>
      </section>
      <section className="card stack">
        <p className="label">{t("dev.medals")}</p>
        <div className="flex">
          {["bronze", "silver", "gold", "special"].map((r) => (
            <Medal key={r} rarity={r} />
          ))}
          <Medal locked />
        </div>
        <div className="ribbon">{t("dev.champion")}</div>
        <p className="label">{t("dev.skeleton")}</p>
        <div className="skeleton" />
        <Empty>{t("common.empty")}</Empty>
      </section>
      <Sheet open={sheet} onClose={() => setSheet(false)} title={t("dev.sheet")}>
        <p>{t("common.saved")}</p>
      </Sheet>
    </main>
  );
}
