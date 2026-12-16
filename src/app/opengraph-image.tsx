import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { he } from "@/lib/i18n/he";

/**
 * 17ז: the picture a shared link shows (WhatsApp, email, social): the logo and a line in Hebrew.
 * The renderer lays text out left to right, so each Hebrew line is written in reverse order of
 * letters (rtl()); lines are pure Hebrew, with no numbers or Latin letters.
 */
export const alt = he.shareApp.ogAlt;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const rtl = (text: string) => [...text].reverse().join("");

const LOGO = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="24" fill="#0F3D2E"/><rect x="18" y="32" width="20" height="20" rx="6" fill="#4ADE80"/><path d="M23 42 L27 46 L33 39" fill="none" stroke="#0F3D2E" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><rect x="42" y="32" width="20" height="20" rx="6" fill="#4ADE80"/><path d="M47 42 L51 46 L57 39" fill="none" stroke="#0F3D2E" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><rect x="67.5" y="33.5" width="17" height="17" rx="5" fill="none" stroke="#fff" stroke-width="3"/><rect x="18" y="62" width="66" height="6" rx="3" fill="rgba(255,255,255,.18)"/><rect x="18" y="62" width="44" height="6" rx="3" fill="#4ADE80"/></svg>`;

export default async function OpenGraphImage() {
  const [regular, bold] = await Promise.all([
    readFile(join(process.cwd(), "assets/fonts/rubik-hebrew-400-normal.woff")),
    readFile(join(process.cwd(), "assets/fonts/rubik-hebrew-700-normal.woff")),
  ]);
  const t = he.shareApp;
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "flex-end",
        gap: 56,
        padding: "0 96px",
        background: "linear-gradient(135deg, #0F3D2E 0%, #14532D 100%)",
        fontFamily: "Rubik",
        color: "white",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
        <div style={{ fontSize: 120, fontWeight: 700, lineHeight: 1.1 }}>{rtl(he.app.name)}</div>
        <div style={{ fontSize: 48, color: "#BBF7D0", marginTop: 12 }}>{rtl(t.ogLine1)}</div>
        <div style={{ fontSize: 40, color: "#E2E8F0", marginTop: 28 }}>{rtl(t.ogLine2)}</div>
      </div>
      <img
        src={`data:image/svg+xml;base64,${Buffer.from(LOGO).toString("base64")}`}
        width={260}
        height={260}
        alt=""
        style={{ borderRadius: 60 }}
      />
    </div>,
    {
      ...size,
      fonts: [
        { name: "Rubik", data: regular, weight: 400, style: "normal" },
        { name: "Rubik", data: bold, weight: 700, style: "normal" },
      ],
    },
  );
}
