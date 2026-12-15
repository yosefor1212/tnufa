import type { TileKey } from "../tiles";

/** Line icons for the menu tiles (24×24, stroke). Decorative: the tile's text names it. */
const PATHS: Record<TileKey, string> = {
  text: "M4 18 9 6l5 12M5.7 14h6.6M15 18l3-7 3 7m-5-2h4",
  theme: "M12 3a9 9 0 1 0 0 18V3Zm0 0a9 9 0 0 1 0 18",
  contrast: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 0v18m0-14h6m-6 4h8m-8 4h8m-8 4h6",
  saturation: "M12 3.5c3 3.6 6 6.9 6 10.3a6 6 0 0 1-12 0c0-3.4 3-6.7 6-10.3Zm-3 11a3 3 0 0 0 3 3",
  links:
    "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1",
  readable: "M6 19 12 5l6 14M8.2 14h7.6M4 19h4m8 0h4",
  spacing: "M3 12h4m10 0h4M5 10l-2 2 2 2m14-4 2 2-2 2M9 17l3-10 3 10m-5-3h4",
  lineHeight: "M10 6h10M10 12h10M10 18h10M5 4v16M3 6l2-2 2 2M3 18l2 2 2-2",
  align: "M4 6h16M10 10h10M4 14h16M10 18h10",
  noMotion: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm-2 6v6m4-6v6",
  hideImages: "M4 5h16v14H4zM4 15l4-4 4 4 3-3 5 5M3 3l18 18",
  bigCursor: "M6 3v16l4.5-4 3 6.5 3-1.4-3-6.4H20L6 3Z",
  readingBar: "M3 10h18v4H3zM5 6h14M5 18h14",
  focus: "M4 8V4h4m8 0h4v4m0 8v4h-4M8 20H4v-4m5-4h6",
};

export function TileIcon({ name }: { name: TileKey }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="28"
      height="28"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
