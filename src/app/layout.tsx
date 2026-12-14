import type { Metadata, Viewport } from "next";
import { Heebo } from "next/font/google";
import { he } from "@/lib/i18n/he";
import { RegisterServiceWorker } from "@/features/pwa";
import "./globals.css";

const heebo = Heebo({ subsets: ["hebrew", "latin"], variable: "--font-heebo", display: "swap" });

export const metadata: Metadata = {
  title: { default: he.app.name, template: `%s · ${he.app.name}` },
  description: he.app.description,
  appleWebApp: { capable: true, title: he.app.name, statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="he" dir="rtl" className={`${heebo.variable} h-full antialiased`}>
      <body className="bg-surface text-ink min-h-full font-sans">
        {children}
        <RegisterServiceWorker />
      </body>
    </html>
  );
}
