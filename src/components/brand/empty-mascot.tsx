/** The same pawn as the landing mascot, illustrated for quiet app states. */
export function EmptyMascot({ pose = "search" }: { pose?: "search" | "sleep" | "wave" }) {
  return (
    <svg
      viewBox="0 0 160 130"
      width="160"
      height="130"
      className="cw-empty-mascot"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M22 116h116" stroke="var(--border-strong)" />
      <g transform={pose === "sleep" ? "rotate(-12 80 100)" : undefined}>
        <path d="M57 104c0-25 9-37 23-42 14 5 23 17 23 42Z" fill="var(--surface-2)" />
        <circle cx="80" cy="43" r="24" fill="var(--surface-1)" />
        <path d="M56 43h48" stroke="var(--lime)" strokeWidth="8" />
        <rect x="47" y="102" width="66" height="12" rx="4" fill="var(--surface-1)" />
        {pose === "sleep" ? (
          <path d="m68 42 5 2 5-2m9 0 5 2 5-2M75 55q5 3 10 0" />
        ) : (
          <>
            <path d="M71 39v7m18-7v7" />
            <path d="M74 54q6 6 12 0" />
          </>
        )}
      </g>
      {pose === "search" ? (
        <g>
          <circle cx="120" cy="65" r="16" fill="var(--bg)" />
          <path d="m131 77 15 19M109 65h8m-4-4v8M100 81l8-5" />
          <circle cx="120" cy="65" r="10" stroke="var(--lime)" />
        </g>
      ) : pose === "wave" ? (
        <g>
          <path d="M101 82q19-3 20-25m-2 2-4-9m7 8 2-11m0 12 7-7" />
          <path d="m134 34 4-4m-1 14h7" stroke="var(--lime)" />
        </g>
      ) : (
        <g stroke="var(--text-2)">
          <path d="m118 52 10 0-10 11h10m-5-35h14l-14 15h14" />
          <path d="M30 98h12" />
        </g>
      )}
    </svg>
  );
}
