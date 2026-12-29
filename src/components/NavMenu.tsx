"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { TU_LIEU } from "@/lib/constants";
import ThemeSwitcher from "./ThemeSwitcher";
import Logo from "./Logo";

export type NavUser = {
  approved: boolean; leader: boolean; admin: boolean; name: string; roleLabel: string; team: string; unread: number;
};

/** Bốn mục chính luôn hiện; hồ sơ, thành viên, cài đặt, giao diện nằm trong nút tài khoản. */
export default function NavMenu({ user }: { user: NavUser }) {
  const path = usePathname();
  const [acct, setAcct] = useState(false);
  useEffect(() => { setAcct(false); }, [path]);

  const main = [
    { href: "/", label: "Biên bản", icon: "📋", on: path === "/" || path.startsWith("/bien-ban") },
    { href: "/lich-sinh-hoat", label: "Lịch họp", icon: "📅", on: path.startsWith("/lich-sinh-hoat") },
    ...(user.leader ? [{ href: TU_LIEU[0].href, label: "Tư liệu", icon: "📁", on: TU_LIEU.some((t) => path.startsWith(t.href)) }] : []),
    { href: "/thong-ke", label: "Thống kê", icon: "📊", on: path.startsWith("/thong-ke") },
  ];
  const badge = user.unread > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-[#e5484d] px-1 text-[11px] font-bold text-white">{user.unread}</span>;
  const item = (href: string, label: string, icon: string, on = path.startsWith(href), extra: React.ReactNode = null) => (
    <Link key={href} href={href} aria-current={on ? "page" : undefined} className={`navitem ${on ? "navitem-on" : ""}`}>
      <span aria-hidden className="navicon">{icon}</span>{label}{extra && <span className="ml-auto">{extra}</span>}
    </Link>
  );
  const account = (
    <div className="grid gap-1">
      {user.approved && item("/ho-so", "Hồ sơ", "🙍")}
      {user.admin && item("/thanh-vien", "Thành viên", "👥")}
      {user.leader && item("/cai-dat-ai", "Cài đặt AI", "🤖")}
      <ThemeSwitcher />
      <form action="/auth/signout" method="post"><button className="navitem w-full"><span aria-hidden className="navicon">↪</span>Đăng xuất</button></form>
    </div>
  );

  return (
    <>
      {/* Máy tính: thanh menu bên trái */}
      <aside className="sidebar hidden print:hidden lg:flex">
        <Link href="/" className="sidebar-brand"><Logo size={42} /><span>Sinh hoạt<br />chuyên môn</span></Link>
        {user.approved && (
          <nav className="mt-6 grid gap-1.5" aria-label="Menu chính">
            {main.map((m) => item(m.href, m.label, m.icon, m.on))}
            {item("/thong-bao", "Thông báo", "🔔", undefined, badge)}
          </nav>
        )}
        <div className="mt-auto pt-4">
          {acct && <div className="mb-2 border-b border-[var(--line)] pb-2">{account}</div>}
          <button type="button" className="navitem w-full" aria-expanded={acct} onClick={() => setAcct(!acct)}>
            <span aria-hidden className="navicon">👤</span><span className="min-w-0 truncate">{user.name}</span><span aria-hidden className="ml-auto text-xs">{acct ? "▼" : "▲"}</span>
          </button>
        </div>
      </aside>

      {/* Điện thoại, máy tính bảng */}
      <header className="mobilebar print:hidden lg:hidden">
        <div className="flex items-center gap-2">
          <Link href="/" className="mobilebar-title"><Logo size={30} /><span className="truncate">Sinh hoạt chuyên môn</span></Link>
          {user.approved && (
            <Link href="/thong-bao" className="btn btn-sm relative" aria-label={`Thông báo${user.unread ? `, ${user.unread} chưa đọc` : ""}`}>
              🔔{badge && <span className="absolute -right-2 -top-2">{badge}</span>}
            </Link>
          )}
          <button type="button" className="btn btn-sm" aria-expanded={acct} aria-label="Tài khoản" onClick={() => setAcct(!acct)}>👤</button>
        </div>
        {acct && <div className="mobilemenu"><p className="px-3 pb-1 text-sm text-gray-500">{user.name}</p>{account}</div>}
      </header>
      {user.approved && (
        <nav className="bottombar print:hidden lg:hidden" aria-label="Menu chính">
          {main.map((m) => <Link key={m.href} href={m.href} aria-current={m.on ? "page" : undefined} className={m.on ? "on" : ""}><span className="ico" aria-hidden>{m.icon}</span>{m.label}</Link>)}
        </nav>
      )}
    </>
  );
}
