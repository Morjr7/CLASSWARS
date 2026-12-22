import { useId } from "react";
import { useTranslation } from "react-i18next";
import { LockKey, Trophy } from "@phosphor-icons/react";
export function Logo() {
  return (
    <span className="logo" aria-label="ClassWars">
      CLASS
      <svg viewBox="0 0 30 26" fill="none" aria-hidden="true">
        <path
          d="m2 3 6 19L15 8l7 14 6-19M6 3l3 10 6-10 6 10 3-10"
          stroke="currentColor"
          strokeWidth="3.2"
          strokeLinejoin="miter"
        />
      </svg>
      ARS
    </span>
  );
}
const colors = [
  "red",
  "wine",
  "orange",
  "yellow",
  "green",
  "forest",
  "navy",
  "royal",
  "black",
  "white",
  "gray",
  "brown",
];
export function hashId(s: string) {
  return [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7);
}
export function schoolInitials(name: string) {
  return (
    name
      .replace(/E\.E\.|EMEF/gi, "")
      .split(/\s+/)
      .filter(
        (w) =>
          ![
            "escola",
            "estadual",
            "municipal",
            "colégio",
            "colegio",
            "de",
            "da",
            "do",
            "exemplo",
          ].includes(w.toLowerCase()),
      )
      .slice(0, 3)
      .map((w) => w[0])
      .join("")
      .toUpperCase() || "CW"
  );
}
const shields = [
  "M8 5H92V56Q90 82 50 98Q10 82 8 56Z",
  "M10 5L50 1 90 5V58Q87 83 50 98Q13 83 10 58Z",
  "M8 2H92V55L75 80 50 98 25 80 8 55Z",
  "M7 8Q50-3 93 8V52Q95 80 50 98Q5 80 7 52Z",
  "M10 5H90V60L50 98 10 60Z",
];
export function SchoolCrest({
  id,
  name,
  size = 48,
  variant = "school",
  classLabel = "8B",
}: {
  id: string;
  name: string;
  size?: number;
  variant?: "school" | "class";
  classLabel?: string;
}) {
  const h = hashId(id);
  const uid = useId().replace(/:/g, "");
  const c1 = `var(--uniform-${colors[h % 12]})`;
  const c2 = `var(--uniform-${colors[((h % 12) + 5) % 12]})`;
  if (variant === "class")
    return (
      <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label={classLabel}>
        <rect x="4" y="4" width="92" height="92" rx="9" fill={c1} />
        <path d="M4 18H96M4 82H96" stroke={c2} strokeWidth="10" />
        <text
          x="50"
          y="64"
          textAnchor="middle"
          fontFamily="Archivo"
          fontWeight="900"
          fontSize="43"
          fill="var(--uniform-white)"
          stroke="var(--uniform-black)"
          strokeWidth="1"
          paintOrder="stroke"
        >
          {classLabel}
        </text>
      </svg>
    );
  return (
    <svg
      className="school-crest"
      width={size}
      height={size * 1.12}
      viewBox="0 0 100 108"
      role="img"
      aria-label={name}
    >
      <defs>
        <clipPath id={uid}>
          <path d={shields[h % 5]} />
        </clipPath>
      </defs>
      <path d={shields[h % 5]} fill={c1} stroke="var(--border-strong)" strokeWidth="2" />
      <g clipPath={`url(#${uid})`}>
        {h % 5 === 0 ? (
          <path d="M-15 18 100 112 124 81 9-13Z" fill={c2} />
        ) : h % 5 === 1 ? (
          <path d="M50 0h50v110H50Z" fill={c2} />
        ) : h % 5 === 2 ? (
          <path d="M0 56 50 22 100 56v20L50 42 0 76Z" fill={c2} />
        ) : h % 5 === 3 ? (
          <path d="M0 35h100v27H0Z" fill={c2} />
        ) : (
          <path d="M20 0v110M50 0v110M80 0v110" stroke={c2} strokeWidth="13" />
        )}
        <path
          d="M17 15H83V55Q81 77 50 88Q19 77 17 55Z"
          fill="none"
          stroke="var(--uniform-white)"
          strokeOpacity=".3"
          strokeWidth="1"
        />
      </g>
      <text
        x="50"
        y="60"
        textAnchor="middle"
        fontFamily="Archivo"
        fontWeight="900"
        fontSize="26"
        fill="var(--uniform-white)"
        stroke="var(--uniform-black)"
        strokeWidth="2"
        paintOrder="stroke"
      >
        {schoolInitials(name)}
      </text>
      <path d="m44 74 6-4 6 4-6 4Z" fill="var(--uniform-white)" />
    </svg>
  );
}
export function Avatar({
  id = "avatar-01",
  name = "",
  size = 48,
  schoolId,
  schoolName,
}: {
  id?: string | null;
  name?: string;
  size?: number;
  schoolId?: string | null;
  schoolName?: string | null;
}) {
  return (
    <span className="avatar" style={{ width: size, height: size }}>
      <img src={`/avatars/${id ?? "avatar-01"}.svg`} alt={name} />
      {schoolId && (
        <span className="mini-crest">
          <SchoolCrest id={schoolId} name={schoolName ?? ""} size={16} />
        </span>
      )}
    </span>
  );
}
export function GameIcon({ game, size = 24 }: { game: string; size?: number }) {
  return (
    <svg
      className="game-icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {game === "xadrez" ? (
        <>
          <path d="M8 5a4 4 0 1 1 8 0c0 2-1 3-2 4l2 7H8l2-7C9 8 8 7 8 5ZM6 20h12M7 16h10l2 4H5Z" />
        </>
      ) : game === "damas" ? (
        <>
          <ellipse cx="12" cy="8" rx="8" ry="4" />
          <path d="M4 8v4c0 5 16 5 16 0V8M4 13v4c0 5 16 5 16 0v-4" />
          <ellipse cx="12" cy="8" rx="4" ry="1.7" />
        </>
      ) : game === "domino" ? (
        <>
          <rect x="5" y="2" width="14" height="20" rx="2" />
          <path d="M5 12h14" />
          <circle cx="10" cy="6" r=".8" fill="currentColor" />
          <circle cx="14" cy="9" r=".8" fill="currentColor" />
          <circle cx="10" cy="16" r=".8" fill="currentColor" />
          <circle cx="14" cy="18" r=".8" fill="currentColor" />
        </>
      ) : game === "batalha-naval" ? (
        <>
          <path d="M3 3h18v18H3ZM3 9h18M3 15h18M9 3v18M15 3v18" strokeOpacity=".4" />
          <circle cx="12" cy="12" r="6" />
          <path d="M12 2v6M12 16v6M2 12h6M16 12h6" />
        </>
      ) : (
        <>
          <path d="M5 19 2 6l7-2 1 4M18 20l4-13-7-2-1 4" />
          <rect x="7" y="8" width="10" height="14" rx="1.5" />
          <text
            x="12"
            y="17"
            textAnchor="middle"
            fontFamily="Archivo"
            fontWeight="800"
            fontSize="5"
            stroke="none"
            fill="currentColor"
          >
            {game === "truco-paulista" ? "SP" : "MG"}
          </text>
        </>
      )}
    </svg>
  );
}
export function Medal({ rarity = "gold", locked = false }: { rarity?: string; locked?: boolean }) {
  return (
    <span className={`medal ${rarity} ${locked ? "locked" : ""}`}>
      {locked ? <LockKey size={25} weight="bold" /> : <Trophy size={28} weight="fill" />}
    </span>
  );
}
export function Chip({ game }: { game: string }) {
  const { t } = useTranslation();
  return (
    <span className="chip">
      <GameIcon game={game} />
      {t(`games.${game}`)}
    </span>
  );
}

/** Selo da escola especial da equipe (network === 'equipe'): escudo dourado sobre preto. */
export function StaffBadge({ size = 38 }: { size?: number }) {
  const { t } = useTranslation();
  return (
    <span className="cw-staff-badge" role="img" aria-label={t("design.staff")}>
      <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
        <path
          d="M24 3 42 9v14c0 11-8 19-18 22C14 42 6 34 6 23V9z"
          fill="#0b0b0b"
          stroke="var(--gold, #d4a017)"
          strokeWidth="3"
        />
        <path
          d="m24 13 3.2 6.6 7.2 1-5.2 5 1.3 7.2L24 29.4l-6.5 3.4 1.3-7.2-5.2-5 7.2-1z"
          fill="var(--gold, #d4a017)"
        />
      </svg>
      <b>{t("design.staff")}</b>
    </span>
  );
}
