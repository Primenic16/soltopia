import type { Metadata, Viewport } from "next";
import { Luckiest_Guy, Nunito_Sans } from "next/font/google";
import "./globals.css";
import { Splash, splashSeenScript } from "@/components/Splash";
import { DeployWatch } from "@/components/DeployWatch";
import { NativeShell } from "@/components/NativeShell";
import { nightScript } from "@/lib/night";

// Owner's pick (2026-12-09, concept board "Q"): Luckiest Guy for titles and buttons, Nunito Sans for reading. Both free (Google Fonts).
const display = Luckiest_Guy({ variable: "--font-display", subsets: ["latin"], weight: "400" });
const body = Nunito_Sans({ variable: "--font-body", subsets: ["latin"], weight: ["500", "700", "800", "900"] });

export const metadata: Metadata = {
  title: "Soltopia",
  description: "Learn to read crypto charts in short lessons with Sollie the dodo, then practise on live market data.",
  appleWebApp: { capable: true, title: "Soltopia", statusBarStyle: "default" },
  icons: { icon: [{ url: "/favicon.ico", sizes: "48x48" }, { url: "/icon-192.png", type: "image/png", sizes: "192x192" }], apple: "/apple-icon.png" }, // Sollie icon, locked by the owner 2026-12-14
};

export const viewport: Viewport = {
  themeColor: "#F7F2FF",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning className={`${display.variable} ${body.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: splashSeenScript }} />
        <script dangerouslySetInnerHTML={{ __html: nightScript }} />
      </head>
      <body>
        <Splash />
        <NativeShell />
        <DeployWatch />
        {children}
      </body>
    </html>
  );
}
