import type { Metadata } from "next";
import "@fontsource-variable/cormorant-garamond";
import "@fontsource-variable/cormorant-garamond/wght-italic.css";
import "@fontsource-variable/inter";
import "@fontsource-variable/noto-sans-thai";
import "@fontsource-variable/noto-serif-thai";
import "@fontsource-variable/jetbrains-mono";
import "katex/dist/katex.min.css";
import "./globals.css";
import { AppShell } from "@/components/shell/app-shell";
import { getUserSettings } from "@/lib/server/user-settings";
import { getIdentity, requireUser } from "@/lib/server/session";

// Every page is personal data behind Cloudflare Access: never prerender or cache.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { default: "The Art of Mastery", template: "%s · The Art of Mastery" },
  description: "ศาสตร์แห่งความเชี่ยวชาญ — ระบบการเรียนรู้และฝึกฝนส่วนบุคคล",
  robots: { index: false, follow: false },
  icons: { icon: "/favicon.svg" },
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const user = await requireUser();
  const settings = await getUserSettings();
  const identity = await getIdentity();
  return (
    <html lang={settings.language} className={settings.theme === "light" ? "light" : "dark"}>
      <body>
        <AppShell initialTheme={settings.theme} userEmail={user.email} canSignOut={identity.method === "password"}>
          {children}
        </AppShell>
      </body>
    </html>
  );
}
