/* Simple, decorative illustrations for the welcome screens (hidden from screen readers). */

const frame = {
  viewBox: "0 0 200 120",
  className: "h-32 w-full",
  "aria-hidden": true,
  focusable: false,
} as const;

export function IdeaIllustration() {
  return (
    <svg {...frame}>
      <rect x="20" y="14" width="160" height="92" rx="16" fill="#f6f6f4" />
      <circle cx="100" cy="52" r="22" fill="#e3e4e0" />
      <path d="M90 76h20M92 84h16" stroke="#0f3d2e" strokeWidth="4" strokeLinecap="round" />
      <path d="M100 40v24M88 52h24" stroke="#0f3d2e" strokeWidth="4" strokeLinecap="round" />
      <path
        d="M58 40l-8-6M142 40l8-6M54 60h-10M146 60h10"
        stroke="#16a34a"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ScoreIllustration() {
  const rows = [5, 3, 4];
  return (
    <svg {...frame}>
      <rect x="20" y="14" width="160" height="92" rx="16" fill="#f6f6f4" />
      {rows.map((n, r) =>
        [0, 1, 2, 3, 4].map((i) => (
          <circle
            key={`${r}-${i}`}
            cx={128 - i * 16}
            cy={38 + r * 22}
            r="6"
            fill={i < n ? "#16a34a" : "#e3e4e0"}
          />
        )),
      )}
      <circle cx="54" cy="60" r="22" fill="none" stroke="#0f3d2e" strokeWidth="4" />
      <circle cx="54" cy="60" r="12" fill="none" stroke="#16a34a" strokeWidth="4" />
      <circle cx="54" cy="60" r="4" fill="#0f3d2e" />
    </svg>
  );
}

export function TodayIllustration() {
  return (
    <svg {...frame}>
      <rect x="20" y="14" width="160" height="92" rx="16" fill="#f6f6f4" />
      {[0, 1, 2].map((r) => (
        <g key={r}>
          <rect x="62" y={32 + r * 24} width="86" height="10" rx="5" fill="#e3e4e0" />
          <rect
            x="152"
            y={28 + r * 24}
            width="18"
            height="18"
            rx="5"
            fill={r < 2 ? "#16a34a" : "#fff"}
            stroke="#16a34a"
            strokeWidth="2"
          />
          {r < 2 ? (
            <path
              d={`M156 ${37 + r * 24}l4 4 6-7`}
              stroke="#fff"
              strokeWidth="3"
              fill="none"
              strokeLinecap="round"
            />
          ) : null}
        </g>
      ))}
      <circle cx="40" cy="40" r="10" fill="#e3e4e0" />
    </svg>
  );
}

export function WeekIllustration() {
  const bars = [30, 46, 22, 54, 38, 60, 26];
  return (
    <svg {...frame}>
      <rect x="20" y="14" width="160" height="92" rx="16" fill="#f6f6f4" />
      {bars.map((h, i) => (
        <rect
          key={i}
          x={160 - i * 18}
          y={92 - h}
          width="12"
          height={h}
          rx="4"
          fill={i === 5 ? "#16a34a" : "#c9ccc8"}
        />
      ))}
      <path
        d="M36 30l6 6 10-12"
        stroke="#0f3d2e"
        strokeWidth="4"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  );
}

export const ILLUSTRATIONS = [
  IdeaIllustration,
  ScoreIllustration,
  TodayIllustration,
  WeekIllustration,
];
