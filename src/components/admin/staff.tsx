// Ações só de administrador na aba Usuários: escola da equipe (ADMINISTRADOR) e papel de moderador.
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Crown, ShieldStar, UsersThree } from "@phosphor-icons/react";
import { adminApi, userFlagsOptions } from "./api";
import { ActionButton, Pill, useRun } from "./common";

export function StaffControls({ userId, self }: { userId: string; self: boolean }) {
  const { t } = useTranslation();
  const run = useRun();
  const q = useQuery(userFlagsOptions(userId));
  if (!q.data) return null;
  const inTeam = q.data.staff_school;
  const isMod = q.data.roles.includes("moderator");
  const isAdmin = q.data.roles.includes("admin");
  return (
    <div className="rounded-md border border-border p-3">
      <p className="mb-2 flex flex-wrap items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        <Crown size={16} /> {t("admin.staff.title")}
        {inTeam && <Pill tone="lime">{t("admin.staff.inTeam")}</Pill>}
        {isAdmin && <Pill tone="lime">admin</Pill>}
        {isMod && <Pill>moderator</Pill>}
      </p>
      <div className="flex flex-wrap gap-1.5">
        <ActionButton
          tone={inTeam ? "danger" : "primary"}
          title={t("admin.staff.teamHelp")}
          onClick={() => {
            if (inTeam && !window.confirm(t("admin.staff.confirmRemove"))) return;
            return run(() => adminApi.setStaffSchool(userId, !inTeam));
          }}
        >
          <UsersThree size={16} /> {inTeam ? t("admin.staff.removeTeam") : t("admin.staff.addTeam")}
        </ActionButton>
        {!isAdmin && (
          <ActionButton tone={isMod ? "danger" : "default"} onClick={() => run(() => adminApi.setRole(userId, "moderator", !isMod))}>
            <ShieldStar size={16} /> {isMod ? t("admin.staff.removeMod") : t("admin.staff.addMod")}
          </ActionButton>
        )}
      </div>
      <p className="help mt-2">{self ? t("admin.staff.selfHelp") : t("admin.staff.teamHelp")}</p>
    </div>
  );
}
