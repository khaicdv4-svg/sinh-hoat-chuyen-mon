import type { Metadata, Viewport } from "next";
import "./globals.css";
import Nav from "@/components/Nav";
import { getProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { THEME_SCRIPT } from "@/lib/theme";

export const metadata: Metadata = {
  title: "Sinh hoạt chuyên môn — Tổ 4",
  description: "Biên bản sinh hoạt chuyên môn điện tử của tổ chuyên môn khối 4",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#1f4f7b" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const profile = await getProfile();
  let unread = 0;
  if (profile?.status === "approved") {
    try {
      const supabase = await createClient();
      const { count } = await supabase.from("shcm_notifications").select("id", { count: "exact", head: true }).eq("user_id", profile.id).is("read_at", null);
      unread = count ?? 0;
    } catch { /* không có thông báo thì thôi, không làm hỏng trang */ }
  }
  return (
    <html lang="vi" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700&family=Noto+Serif:wght@600;700&display=swap" rel="stylesheet" />
      </head>
      <body className="shell">
        <Nav profile={profile} unread={unread} />
        <main className="mx-auto w-full min-w-0 max-w-[88rem] flex-1 px-4 pb-28 pt-4 sm:px-6 lg:px-10 lg:pb-10 lg:pt-8">{children}</main>
      </body>
    </html>
  );
}
