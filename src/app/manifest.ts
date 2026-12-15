import type { MetadataRoute } from "next";
import { he } from "@/lib/i18n/he";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/today",
    name: `${he.app.name}: ${he.app.tagline}`,
    short_name: he.app.name,
    description: he.app.description,
    lang: "he",
    dir: "rtl",
    start_url: "/today",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f4f6f1",
    theme_color: "#f4f6f1",
    // 15ב: "share" from other apps opens /share with what was shared.
    share_target: {
      action: "/share",
      method: "GET",
      params: { title: "title", text: "text", url: "url" },
    },
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
