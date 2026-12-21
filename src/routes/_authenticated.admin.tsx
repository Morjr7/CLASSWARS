import { createFileRoute } from "@tanstack/react-router";
import { AdminPanel, ADMIN_TABS, type AdminTab } from "@/components/admin/admin-panel";
import { meta } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/admin")({
  validateSearch: (s: Record<string, unknown>): { aba?: AdminTab } =>
    typeof s["aba"] === "string" && (ADMIN_TABS as readonly string[]).includes(s["aba"]) ? { aba: s["aba"] as AdminTab } : {},
  head: () => ({ ...meta("Administração"), meta: [...meta("Administração").meta, { name: "robots", content: "noindex,nofollow" }] }),
  component: AdminPanel,
});
