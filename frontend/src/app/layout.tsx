import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans, IBM_Plex_Sans_Arabic } from "next/font/google";
import type { ReactNode } from "react";
import { ClientOnly } from "@/components/common/client-only";
import { AppToaster } from "@/components/common/app-toaster";
import { AuthProvider } from "@/providers/auth";
import { PreferencesProvider } from "@/providers/preferences";
import "./globals.css";

const latin = IBM_Plex_Sans({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600"],
  variable: "--font-latin",
});
const arabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["400", "500", "600"],
  variable: "--font-arabic",
  preload: false,
});

const DESCRIPTION =
  "Surveillance de la qualité de l'eau et alertes pour les fermes aquacoles en Algérie";

export const metadata: Metadata = {
  title: { default: "Aqua Farm", template: "%s · Aqua Farm" },
  description: DESCRIPTION,
  manifest: "/manifest.json",
  icons: { icon: "/icon.svg", apple: "/icon.svg" },
  openGraph: { title: "Aqua Farm", description: DESCRIPTION, type: "website" },
};

export const viewport: Viewport = { themeColor: "#0b2c35" };

/** Runs before paint so a stored dark theme or Arabic layout never flashes. */
const BOOT_SCRIPT = `try{var d=document.documentElement,g=function(k){return JSON.parse(localStorage.getItem("aquafarm:"+k))},t=g("theme");if(t==="dark"||(!t&&matchMedia("(prefers-color-scheme: dark)").matches))d.classList.add("dark");if(g("language")==="ar"){d.lang="ar";d.dir="rtl"}}catch(e){}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="fr"
      dir="ltr"
      className={`${latin.variable} ${arabic.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: BOOT_SCRIPT }} />
      </head>
      <body className="font-sans">
        <ClientOnly>
          <PreferencesProvider>
            <AuthProvider>{children}</AuthProvider>
            <AppToaster />
          </PreferencesProvider>
        </ClientOnly>
      </body>
    </html>
  );
}
