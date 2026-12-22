// Ações só de administrador na aba Usuários: escola da equipe (ADMINISTRADOR) e papel de moderador.
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Crown, ShieldStar, UsersThree } from "@phosphor-icons/react";
import { adminApi, isMissingFunction, userFlagsOptions } from "./api";
import { ActionButton, Pill, useRun } from "./common";

export function StaffControls({ userId, self }: { userId: string; self: boolean }) {
  const { t } = useTranslation();
  const run = useRun();
  const q = useQuery(userFlagsOptions(userId));
  if (q.error && isMissingFunction(q.error))
    return <p className="rounded-md border border-dashed border-border p-3 text-sm text-muted-foreground">{t("admin.setup.staff")}</p>;
  if (!q.data) return null;
  const inTeam = q.data.staff_school;
  const isMod = q.data.roles.includes("moderator");
  const isAdmin = q.data.roles.includes("admin");
  return (
    <div className="rounded-md border border-border p-3">
      <p className="mb-2 [display:flex] flex-wrap items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        <Crown size={16} /> {t("admin.staff.title")}
        {inTeam && (
          <span
            className="inline-flex items-center gap-1 rounded-full border-2 px-2 py-0.5 font-mono text-[11px] uppercase tracking-wide"
            style={{ borderColor: "var(--gold)", color: "var(--gold)" }}
          >
            <Crown size={12} weight="fill" /> {t("admin.staff.inTeam")}
          </span>
        )}
        {isAdmin && <Pill tone="lime">admin</Pill>}
        {isMod && <Pill>moderator</Pill>}
      </p>
      <div className="[display:flex] flex-wrap gap-1.5">
        <ActionButton
          tone={inTeam ? "danger" : "primary"}
          title={t("admin.staff.teamHelp")}
          confirm={inTeam ? t("admin.staff.confirmRemoveShort") : t("admin.confirm.generic")}
          onClick={() => {
            return run(() => adminApi.setStaffSchool(userId, !inTeam));
          }}
        >
          <UsersThree size={16} /> {inTeam ? t("admin.staff.removeTeam") : t("admin.staff.addTeam")}
        </ActionButton>
        {!isAdmin && (
          <ActionButton tone={isMod ? "danger" : "default"} confirm={t("admin.confirm.generic")} onClick={() => run(() => adminApi.setRole(userId, "moderator", !isMod))}>
            <ShieldStar size={16} /> {isMod ? t("admin.staff.removeMod") : t("admin.staff.addMod")}
          </ActionButton>
        )}
      </div>
      <p className="help mt-2">{self ? t("admin.staff.selfHelp") : t("admin.staff.teamHelp")}</p>
    </div>
  );
}
