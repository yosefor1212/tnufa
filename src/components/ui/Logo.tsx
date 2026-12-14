/**
 * The Tnufa mark (for light backgrounds): two checked boxes, one open box,
 * and a progress bar. The app icon / favicon version lives in src/app/icon.svg.
 */
export function LogoMark({ height = 28, className }: { height?: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 110 80"
      height={height}
      width={(height * 110) / 80}
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <rect x="6" y="14" width="28" height="28" rx="8" fill="#16A34A" />
      <path
        d="M13 28 L18 33 L27 23"
        fill="none"
        stroke="#fff"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="41" y="14" width="28" height="28" rx="8" fill="#16A34A" />
      <path
        d="M48 28 L53 33 L62 23"
        fill="none"
        stroke="#fff"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect
        x="78"
        y="16"
        width="24"
        height="24"
        rx="7"
        fill="none"
        stroke="#0F3D2E"
        strokeWidth="4"
      />
      <rect x="6" y="56" width="96" height="8" rx="4" fill="#DCEFE2" />
      <rect x="6" y="56" width="63" height="8" rx="4" fill="#0F3D2E" />
    </svg>
  );
}
