import type { Metadata, Viewport } from "next";
import { Rubik } from "next/font/google";
import { he } from "@/lib/i18n/he";
import { RegisterServiceWorker } from "@/features/pwa";
import { AccessibilityMenu, EARLY_SCRIPT } from "@/features/accessibility";
import "./globals.css";

const rubik = Rubik({ subsets: ["hebrew", "latin"], variable: "--font-rubik", display: "swap" });

export const metadata: Metadata = {
  title: { default: he.app.name, template: `%s · ${he.app.name}` },
  description: he.app.description,
  appleWebApp: { capable: true, title: he.app.name, statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f6f4" },
    { media: "(prefers-color-scheme: dark)", color: "#101412" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="he"
      dir="rtl"
      className={`${rubik.variable} h-full antialiased`}
      // the accessibility classes are set before React loads (EARLY_SCRIPT)
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: EARLY_SCRIPT }} />
      </head>
      <body className="bg-surface text-ink min-h-full font-sans">
        {children}
        <AccessibilityMenu />
        <RegisterServiceWorker />
      </body>
    </html>
  );
}
