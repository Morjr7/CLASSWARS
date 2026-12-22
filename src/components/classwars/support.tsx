import { useState } from "react";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Bell, Lifebuoy, Check, Checks } from "@phosphor-icons/react";
import { toast } from "sonner";
import { usePlayer } from "@/hooks/use-player";
import { supportOptions, notificationOptions, type School } from "@/lib/classwars-data";
import { supabase } from "@/integrations/supabase/client";
import { Button, Field, Empty } from "./ui";
import { ChoiceGroup, SchoolSearch } from "./school-search";
export function Support() {
  const { t } = useTranslation();
  const p = usePlayer();
  const query = useQueryClient();
  const [subject, setSubject] = useState("account");
  const [message, setMessage] = useState("");
  const [school, setSchool] = useState<School | null>(null);
  const [busy, setBusy] = useState(false);
  const tickets = useSuspenseQuery(supportOptions(p.id)).data;
  return (
    <main className="app-main">
      <div className="page-title">
        <h1>{t("support.title")}</h1>
        <p>{t("support.copy")}</p>
      </div>
      <div className="app-grid">
        <form
          className="card stack"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            const { error } = await supabase.rpc("submit_support", {
              subject,
              message,
              ...(school ? { new_school: school.id } : {}),
            });
            setBusy(false);
            if (error) toast.error(t("common.error"));
            else {
              toast.success(t("support.sent"));
              setMessage("");
              await query.invalidateQueries({ queryKey: ["support"] });
            }
          }}
        >
          <ChoiceGroup
            label={t("support.subject")}
            values={["school", "account", "report", "suggestion", "other"].map((v) => ({
              value: v,
              label: t(`support.subjects.${v}`),
            }))}
            value={subject}
            onChange={setSubject}
          />
          {subject === "school" && (
            <>
              <p className="label">{t("support.newSchool")}</p>
              <SchoolSearch global onSelect={setSchool} selectedId={school?.id ?? null} />
              {school && <p>{school.name}</p>}
            </>
          )}
          <Field label={t("support.message")}>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              minLength={10}
              maxLength={2000}
              required
            />
          </Field>
          <p className="help mono">{message.length}/2000</p>
          <Button
            type="submit"
            variant="primary"
            loading={busy}
            disabled={message.trim().length < 10 || (subject === "school" && !school)}
          >
            {t("common.send")}
          </Button>
        </form>
        <section className="card">
          <p className="label">{t("support.mine")}</p>
          {tickets.length ? (
            tickets.map((ticket, ti) => (
              <div
                className="friend-row pg-in"
                key={ticket.id}
                style={{ ["--i" as string]: Math.min(ti, 8) }}
              >
                <div className="between">
                  <strong>{t(`support.subjects.${ticket.subject}`)}</strong>
                  <span className="badge">{t(`support.status.${ticket.status}`)}</span>
                </div>
                <p className="muted" style={{ marginTop: 12, whiteSpace: "pre-wrap" }}>
                  {ticket.message}
                </p>
                <p className="help" style={{ marginTop: 12 }}>
                  {new Date(ticket.created_at ?? "").toLocaleDateString("pt-BR")}
                </p>
              </div>
            ))
          ) : (
            <Empty icon={<Lifebuoy size={40} />}>{t("support.empty")}</Empty>
          )}
        </section>
      </div>
    </main>
  );
}
export function Notifications() {
  const { t } = useTranslation();
  const p = usePlayer();
  const query = useQueryClient();
  const items = useSuspenseQuery(notificationOptions(p.id)).data;
  // ids em animação de "lido": o traço verde recolhe e o check estoura antes de salvar
  const [reading, setReading] = useState<string[]>([]);
  const unread = items.filter((n) => !n.read_at && !reading.includes(n.id));
  async function markRead(ids: string[]) {
    if (!ids.length) return;
    setReading((r) => [...r, ...ids]);
    await new Promise((r) => setTimeout(r, 480));
    const results = await Promise.all(
      ids.map((id) => supabase.rpc("read_notification", { notification: id })),
    );
    if (results.some((r) => r.error)) toast.error(t("common.error"));
    await query.invalidateQueries({ queryKey: ["notifications"] });
    setReading((r) => r.filter((id) => !ids.includes(id)));
  }
  return (
    <main className="app-main">
      <div className="page-title pg-notif-head">
        <h1>
          {t("notifications.title")}
          {unread.length > 0 && (
            <span
              className="pg-unread-count"
              aria-label={t("pages.unread", { count: unread.length })}
            >
              {unread.length}
            </span>
          )}
        </h1>
        {items.filter((n) => !n.read_at).length > 1 && (
          <button
            className="ghost"
            disabled={!unread.length}
            onClick={() => void markRead(unread.map((n) => n.id))}
          >
            <Checks size={18} weight="bold" />
            {t("pages.markAll")}
          </button>
        )}
      </div>
      <div className="card" style={{ padding: 0 }}>
        {items.length ? (
          items.map((n, i) => {
            const payload =
              n.payload && typeof n.payload === "object" && !Array.isArray(n.payload)
                ? n.payload
                : {};
            const name = typeof payload["name"] === "string" ? payload["name"] : "";
            const medal =
              typeof payload["medal_id"] === "string" ? t(`medals.${payload["medal_id"]}`) : "";
            const isReading = reading.includes(n.id);
            return (
              <div
                className={`notification-row pg-notif ${!n.read_at ? "unread" : ""}`}
                data-reading={isReading ? "1" : undefined}
                style={{ ["--i" as string]: Math.min(i, 10) }}
                key={n.id}
              >
                <span className="pg-notif-icon" aria-hidden="true">
                  <Bell size={21} weight={n.read_at ? "bold" : "fill"} />
                </span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p>
                    {t(`notifications.${n.type}`, { name, medal, defaultValue: t("common.empty") })}
                  </p>
                  <p className="help">{new Date(n.created_at ?? "").toLocaleDateString("pt-BR")}</p>
                  {n.type === "friend_request" && (
                    <Link to="/amigos" className="ghost">
                      {t("friends.requests")}
                    </Link>
                  )}
                </div>
                {!n.read_at && (
                  <button
                    className="icon-btn pg-read-btn"
                    aria-label={t("notifications.read")}
                    disabled={isReading}
                    onClick={() => void markRead([n.id])}
                  >
                    <Check size={20} weight="bold" />
                  </button>
                )}
              </div>
            );
          })
        ) : (
          <Empty pose="sleep" icon={<Bell size={42} />}>
            {t("notifications.empty")}
          </Empty>
        )}
      </div>
    </main>
  );
}
