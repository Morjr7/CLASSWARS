import { useState } from "react";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Bell, Lifebuoy, Check } from "@phosphor-icons/react";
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
            tickets.map((ticket) => (
              <div className="friend-row" key={ticket.id}>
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
  return (
    <main className="app-main">
      <div className="page-title">
        <h1>{t("notifications.title")}</h1>
      </div>
      <div className="card" style={{ padding: 0 }}>
        {items.length ? (
          items.map((n) => {
            const payload =
              n.payload && typeof n.payload === "object" && !Array.isArray(n.payload)
                ? n.payload
                : {};
            const name = typeof payload["name"] === "string" ? payload["name"] : "";
            const medal =
              typeof payload["medal_id"] === "string" ? t(`medals.${payload["medal_id"]}`) : "";
            return (
              <div className={`notification-row ${!n.read_at ? "unread" : ""}`} key={n.id}>
                <Bell size={23} weight={n.read_at ? "bold" : "fill"} />
                <div style={{ flex: 1 }}>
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
                    className="icon-btn"
                    aria-label={t("notifications.read")}
                    onClick={async () => {
                      const { error } = await supabase.rpc("read_notification", {
                        notification: n.id,
                      });
                      if (error) toast.error(t("common.error"));
                      else await query.invalidateQueries({ queryKey: ["notifications"] });
                    }}
                  >
                    <Check size={20} />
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
