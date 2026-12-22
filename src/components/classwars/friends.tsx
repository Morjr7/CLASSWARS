import { classLabel } from "@/lib/classwars-rules";
import { useState, useEffect, useRef } from "react";
import { Link } from "@tanstack/react-router";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { QRCodeSVG } from "qrcode.react";
import { UsersThree, QrCode, Copy, ArrowRight, Sword } from "@phosphor-icons/react";
import { formatDistanceToNow } from "date-fns";
import { ptBR, enUS } from "date-fns/locale";
import { toast } from "sonner";
import { usePlayer } from "@/hooks/use-player";
import { friendsOptions } from "@/lib/classwars-data";
import { supabase } from "@/integrations/supabase/client";
import { Avatar } from "@/components/brand/brand";
import { Button, Tabs, Field, Empty, Sheet, copyCode } from "./ui";
import { ChoiceGroup } from "./school-search";
function Camera({ onCode }: { onCode: (code: string) => void }) {
  const { t } = useTranslation();
  const ref = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let stream: MediaStream | undefined;
    let frame = 0;
    let stopped = false;
    async function start() {
      try {
        type Detector = { detect: (video: HTMLVideoElement) => Promise<{ rawValue: string }[]> };
        const ctor = (
          window as unknown as { BarcodeDetector?: new (o: { formats: string[] }) => Detector }
        ).BarcodeDetector;
        if (!ctor) {
          setError(t("friends.unsupported"));
          return;
        }
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
        });
        if (stopped) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        if (ref.current) {
          ref.current.srcObject = stream;
          await ref.current.play();
        }
        const detector = new ctor({ formats: ["qr_code"] });
        async function tick() {
          if (stopped) return;
          if (ref.current && ref.current.readyState >= 2) {
            const codes = await detector.detect(ref.current);
            const raw = codes[0]?.rawValue;
            if (raw) {
              const match =
                raw.match(/\/u\/([A-Z]{1,10})(\d{4})(?:$|[?#])/i) ||
                raw.match(/^([A-Z]{1,10})#(\d{4})$/i);
              if (match) {
                onCode(`${match[1]}#${match[2]}`.toUpperCase());
                return;
              }
            }
          }
          frame = requestAnimationFrame(
            () => void tick().catch(() => setError(t("friends.cameraError"))),
          );
        }
        void tick();
      } catch {
        setError(t("friends.cameraError"));
      }
    }
    void start();
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [onCode, t]);
  return (
    <>
      {error ? (
        <p role="alert" className="help">
          {error}
        </p>
      ) : (
        <video
          className="camera-video"
          ref={ref}
          muted
          playsInline
          aria-label={t("friends.scan")}
        />
      )}
    </>
  );
}
export function Friends() {
  const { t, i18n } = useTranslation();
  const p = usePlayer();
  const query = useQueryClient();
  const [tab, setTab] = useState("friends");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [scan, setScan] = useState(false);
  const [target, setTarget] = useState("");
  const [report, setReport] = useState("");
  const [reason, setReason] = useState("ofensa");
  const [details, setDetails] = useState("");
  const data = useSuspenseQuery(friendsOptions(p.id)).data;
  const accepted = data.friendships.filter((f) => f.status === "accepted");
  const requests = data.friendships.filter((f) => f.status === "pending");
  async function action(id: string, action: string) {
    const { error } = await supabase.rpc("friend_action", { friendship: id, action });
    if (error) toast.error(t("friends.failed"));
    else await query.invalidateQueries({ queryKey: ["friends"] });
  }
  async function send() {
    setBusy(true);
    const { data, error } = await supabase.rpc("send_friend_request", {
      code: code.toUpperCase().trim(),
    });
    setBusy(false);
    const ok = !error && data && typeof data === "object" && !Array.isArray(data) && data["ok"];
    if (ok) {
      toast.success(t("friends.sent"));
      await query.invalidateQueries({ queryKey: ["friends"] });
      setTab("requests");
    } else toast.error(t("friends.failed"));
  }
  return (
    <main className="app-main friends-page">
      <div className="page-title friends-intro">
        <h1>{t("friends.title")}</h1>
      </div>
      <Tabs
        value={tab}
        onChange={setTab}
        label={t("nav.friends")}
        options={[
          { value: "friends", label: t("nav.friends") },
          { value: "requests", label: t("friends.requests") },
          { value: "add", label: t("friends.add") },
        ]}
      />
      <div className="card friends-content" style={{ marginTop: 24 }}>
        {tab === "friends" &&
          (accepted.length ? (
            accepted.map((f, fi) => {
              const id = f.requester_id === p.id ? f.addressee_id : f.requester_id;
              const other = data.profiles.find((o) => o.id === id);
              const online =
                !!other?.last_seen_at &&
                Date.now() - new Date(other.last_seen_at).getTime() < 300000;
              return other ? (
                <div
                  className="friend-row pg-friend"
                  key={f.id}
                  data-online={online ? "1" : undefined}
                  style={{ ["--i" as string]: Math.min(fi, 8) }}
                >
                  <div className="pg-friend-top">
                    <div className="flex" style={{ minWidth: 0 }}>
                      <Avatar id={other.avatar_id} name={other.public_name ?? ""} size={48} />
                      <div style={{ minWidth: 0 }}>
                        <strong>{other.public_name}</strong>
                        <p className="help">
                          {online && <span className="pg-online" aria-hidden="true" />}
                          {classLabel(other.grade, other.class_letter)} ·{" "}
                          {other.last_seen_at
                            ? online
                              ? t("friends.online")
                              : t("friends.seen", {
                                  time: formatDistanceToNow(new Date(other.last_seen_at), {
                                    addSuffix: true,
                                    locale: i18n.language === "en" ? enUS : ptBR,
                                  }),
                                })
                            : t("common.off")}
                        </p>
                      </div>
                    </div>
                    <div className="pg-friend-actions">
                      <Link
                        to="/jogar"
                        className="pg-challenge"
                        style={{ ["--i" as string]: Math.min(fi, 8) }}
                        aria-label={t("pages.challengeAria", { name: other.public_name ?? "" })}
                      >
                        <Sword size={18} weight="bold" aria-hidden="true" />
                        <span>{t("pages.challenge")}</span>
                      </Link>
                      <Link
                        to="/u/$codigo"
                        params={{ codigo: other.user_code_slug ?? "" }}
                        className="icon-btn"
                        aria-label={t("friends.view")}
                      >
                        <ArrowRight size={18} />
                      </Link>
                    </div>
                  </div>
                  <div className="friend-menu">
                    <Button onClick={() => void action(f.id, "cancel")}>
                      {t("friends.remove")}
                    </Button>
                    <Button onClick={() => setTarget(id ?? "")}>{t("friends.block")}</Button>
                    <Button variant="danger" onClick={() => setReport(id ?? "")}>
                      {t("friends.report")}
                    </Button>
                  </div>
                </div>
              ) : null;
            })
          ) : (
            <Empty
              pose="wave"
              icon={<UsersThree size={44} />}
              action={<Button onClick={() => setTab("add")}>{t("friends.add")}</Button>}
            >
              {t("friends.empty")}
            </Empty>
          ))}
        {tab === "requests" &&
          (requests.length ? (
            <div className="stack">
              {["received", "outgoing"].map((kind) => (
                <section key={kind}>
                  <p className="label">{t(`friends.${kind}`)}</p>
                  {requests
                    .filter((f) =>
                      kind === "received" ? f.addressee_id === p.id : f.requester_id === p.id,
                    )
                    .map((f, ri) => {
                      const other = data.profiles.find(
                        (o) => o.id === (kind === "received" ? f.requester_id : f.addressee_id),
                      );
                      return (
                        <div
                          className="friend-row between pg-friend"
                          key={f.id}
                          style={{ ["--i" as string]: Math.min(ri, 8) }}
                        >
                          <div className="flex">
                            <Avatar
                              id={other?.avatar_id ?? "avatar-01"}
                              name={other?.public_name ?? ""}
                              size={40}
                            />
                            <strong>{other?.public_name ?? t("profile.unavailable")}</strong>
                          </div>
                          <div className="flex">
                            {kind === "received" ? (
                              <>
                                <Button
                                  variant="primary"
                                  onClick={() => void action(f.id, "accept")}
                                >
                                  {t("friends.accept")}
                                </Button>
                                <Button onClick={() => void action(f.id, "decline")}>
                                  {t("friends.decline")}
                                </Button>
                              </>
                            ) : (
                              <Button onClick={() => void action(f.id, "cancel")}>
                                {t("common.cancel")}
                              </Button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                </section>
              ))}
            </div>
          ) : (
            <Empty icon={<UsersThree size={44} />}>{t("friends.requestsEmpty")}</Empty>
          ))}
        {tab === "add" && (
          <div className="stack pg-add-code" style={{ maxWidth: 550, margin: "auto" }}>
            <Field label={t("friends.code")}>
              <input
                value={code}
                placeholder="NOME#1234"
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                maxLength={15}
              />
            </Field>
            <Button
              variant="primary"
              loading={busy}
              disabled={!/^[A-Z]{1,10}#\d{4}$/.test(code)}
              onClick={() => void send()}
            >
              {t("friends.send")}
            </Button>
            <Button onClick={() => setScan(true)}>
              <QrCode size={20} />
              {t("friends.scan")}
            </Button>
            <div
              style={{ borderTop: "1px solid var(--border)", paddingTop: 20, textAlign: "center" }}
            >
              <p className="mono pg-my-code" style={{ fontSize: 22 }}>
                {p.user_code}
              </p>
              <button className="ghost" onClick={() => void copyCode(p.user_code ?? "", t)}>
                <Copy size={16} />
                {t("common.copy")}
              </button>
              <div className="qr">
                <QRCodeSVG value={`https://classwarsapp.com/u/${p.user_code_slug}`} size={170} />
              </div>
              <a
                className="btn"
                target="_blank"
                rel="noopener noreferrer"
                href={`https://wa.me/?text=${encodeURIComponent(t("friends.shareMessage", { code: p.user_code, slug: p.user_code_slug }))}`}
              >
                {t("friends.share")}
              </a>
            </div>
          </div>
        )}
      </div>
      <Sheet open={scan} onClose={() => setScan(false)} title={t("friends.cameraTitle")}>
        <Camera
          onCode={(value) => {
            setCode(value);
            setScan(false);
          }}
        />
      </Sheet>
      <Sheet
        open={!!target}
        onClose={() => setTarget("")}
        title={t("friends.block")}
        description={t("friends.blockConfirm")}
      >
        <Button
          variant="danger"
          style={{ marginTop: 24 }}
          onClick={async () => {
            const { error } = await supabase.rpc("block_player", { target });
            if (error) toast.error(t("common.error"));
            else {
              setTarget("");
              await query.invalidateQueries({ queryKey: ["friends"] });
            }
          }}
        >
          {t("common.confirm")}
        </Button>
      </Sheet>
      <Sheet open={!!report} onClose={() => setReport("")} title={t("friends.reportTitle")}>
        <div className="stack">
          <ChoiceGroup
            label={t("friends.reason")}
            value={reason}
            onChange={setReason}
            values={[
              "ofensa",
              "assedio",
              "conteudo_sexual",
              "trapaca",
              "perfil_falso",
              "outro",
            ].map((v) => ({ value: v, label: t(`friends.reasons.${v}`) }))}
          />
          <Field label={t("friends.details")}>
            <textarea
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              maxLength={2000}
            />
          </Field>
          <Button
            variant="danger"
            onClick={async () => {
              const { error } = await supabase.rpc("report_player", {
                target: report,
                reason,
                details,
              });
              if (error) toast.error(t("common.error"));
              else {
                toast.success(t("friends.reportSaved"));
                setReport("");
              }
            }}
          >
            {t("common.send")}
          </Button>
        </div>
      </Sheet>
    </main>
  );
}
