"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import ThemeSwitcher from "./ThemeSwitcher";
import Logo from "./Logo";
import Icon, { type IconName } from "./Icon";

export type NavUser = {
  approved: boolean; leader: boolean; admin: boolean; name: string; roleLabel: string; team: string; unread: number;
};

type Item = { href: string; label: string; icon: IconName; badge?: number };

const TU_LIEU: Item[] = [
  { href: "/ke-hoach", label: "Kế hoạch năm", icon: "calendar" },
  { href: "/van-ban-moi", label: "Văn bản chỉ đạo", icon: "file" },
  { href: "/nguon-tu-lieu", label: "Nguồn tư liệu cho AI", icon: "book" },
  { href: "/mau-bieu", label: "Mẫu biểu", icon: "layers" },
];

/**
 * Menu chính. Máy tính: thanh bên trái chia nhóm. Điện thoại, máy tính bảng: thanh trên gọn
 * và thanh dưới 4–5 ô, các mục ít dùng nằm trong ngăn "Thêm" kéo lên từ dưới.
 */
export default function NavMenu({ user }: { user: NavUser }) {
  const path = usePathname();
  const [sheet, setSheet] = useState(false);
  useEffect(() => { setSheet(false); }, [path]);

  const on = (href: string) => (href === "/" ? path === "/" || path.startsWith("/bien-ban/") && !path.startsWith("/bien-ban/moi") : path.startsWith(href));
  const inMore = [...TU_LIEU.map((t) => t.href), "/bai-nghien-cuu", "/thanh-vien", "/cai-dat-ai", "/ho-so"].some((h) => path.startsWith(h));

  const link = (it: Item, sub = false) => (
    <Link key={it.href} href={it.href} className={`navitem ${sub ? "navitem-sub" : ""} ${on(it.href) ? "navitem-on" : ""}`}>
      <span className="navicon"><Icon name={it.icon} size={19} /></span>{it.label}
      {!!it.badge && <span className="navcount">{it.badge}</span>}
    </Link>
  );

  const manage: Item[] = [
    ...(user.admin ? [{ href: "/thanh-vien", label: "Thành viên tổ", icon: "users" as IconName }] : []),
    ...(user.leader ? [{ href: "/cai-dat-ai", label: "Cài đặt AI", icon: "sparkles" as IconName }] : []),
    { href: "/ho-so", label: "Hồ sơ của tôi", icon: "user" },
  ];

  const account = (
    <div className="flex items-center gap-2.5 rounded-xl border border-[var(--line)] p-2">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--brand-wash)] font-bold text-[var(--brand-dark)]">
        {(user.name || "?").trim().split(/\s+/).pop()?.charAt(0).toUpperCase()}
      </span>
      <span className="min-w-0 flex-1 leading-tight">
        <span className="block truncate text-sm font-semibold">{user.name}</span>
        <span className="block text-xs text-gray-500">{user.roleLabel}</span>
      </span>
      <form action="/auth/signout" method="post">
        <button className="iconbtn" aria-label="Đăng xuất" title="Đăng xuất"><Icon name="logout" size={18} /></button>
      </form>
    </div>
  );

  return (
    <>
      {/* ===== Máy tính: thanh bên trái ===== */}
      <aside className="sidebar hidden print:hidden lg:flex">
        <Link href="/" className="sidebar-brand">
          <Logo size={40} />
          <span><b>Sổ sinh hoạt<br />chuyên môn</b><small>{user.team}</small></span>
        </Link>

        {user.approved && (
          <nav className="mt-4 grid" aria-label="Menu chính">
            {user.leader && (
              <Link href="/bien-ban/moi" className="btn btn-primary mx-1 mb-1 justify-start">
                <Icon name="plus" size={18} /> Tạo biên bản
              </Link>
            )}
            <p className="navlabel">Sinh hoạt tổ</p>
            <div className="navgroup">
              {link({ href: "/", label: "Tổng quan", icon: "home" })}
              {link({ href: "/lich-sinh-hoat", label: "Lịch sinh hoạt", icon: "calendar" })}
              {link({ href: "/thong-bao", label: "Thông báo", icon: "bell", badge: user.unread })}
            </div>
            <p className="navlabel">Theo văn bản chỉ đạo</p>
            <div className="navgroup">
              {link({ href: "/thong-ke", label: "Tiến độ – Báo cáo", icon: "target" })}
              {link({ href: "/bai-nghien-cuu", label: "Bài nghiên cứu", icon: "book" })}
            </div>
            {user.leader && (
              <>
                <p className="navlabel">Tư liệu</p>
                <div className="navgroup">{TU_LIEU.map((t) => link(t, true))}</div>
              </>
            )}
            <p className="navlabel">Quản lí</p>
            <div className="navgroup">{manage.map((t) => link(t, true))}</div>
          </nav>
        )}
        <div className="mt-auto grid gap-2 pt-5">
          <ThemeSwitcher placement="up" />
          {account}
        </div>
      </aside>

      {/* ===== Điện thoại, máy tính bảng: thanh trên ===== */}
      <header className="mobilebar print:hidden lg:hidden">
        <Link href="/" className="mobilebar-title"><Logo size={30} /><span className="truncate">Sinh hoạt chuyên môn</span></Link>
        {user.approved && (
          <Link href="/thong-bao" className="iconbtn" aria-label={`Thông báo${user.unread ? `, ${user.unread} chưa đọc` : ""}`}>
            <Icon name="bell" size={21} />
            {user.unread > 0 && <span className="dot">{user.unread}</span>}
          </Link>
        )}
        {!user.approved && (
          <form action="/auth/signout" method="post"><button className="iconbtn" aria-label="Đăng xuất"><Icon name="logout" size={20} /></button></form>
        )}
      </header>

      {/* ===== Điện thoại, máy tính bảng: thanh dưới ===== */}
      {user.approved && (
        <>
          {sheet && (
            <>
              <div className="sheet-backdrop lg:hidden" onClick={() => setSheet(false)} aria-hidden />
              <div className="bottomsheet lg:hidden print:hidden" role="dialog" aria-label="Thêm chức năng">
                <p className="navlabel !mt-0">Theo văn bản chỉ đạo</p>
                <div className="navgroup">{link({ href: "/bai-nghien-cuu", label: "Bài nghiên cứu", icon: "book" }, true)}</div>
                {user.leader && (
                  <>
                    <p className="navlabel">Tư liệu</p>
                    <div className="navgroup">{TU_LIEU.map((t) => link(t, true))}</div>
                  </>
                )}
                <p className="navlabel">Quản lí</p>
                <div className="navgroup">{manage.map((t) => link(t, true))}</div>
                <div className="mt-4 grid gap-2">
                  <ThemeSwitcher placement="up" />
                  {account}
                </div>
              </div>
            </>
          )}
          <nav className="bottombar print:hidden lg:hidden" aria-label="Menu chính">
            <Link href="/" className={on("/") ? "on" : ""}><span className="ico"><Icon name="home" size={21} /></span>Tổng quan</Link>
            <Link href="/lich-sinh-hoat" className={on("/lich-sinh-hoat") ? "on" : ""}><span className="ico"><Icon name="calendar" size={21} /></span>Lịch</Link>
            {user.leader && (
              <Link href="/bien-ban/moi" className={`fab ${on("/bien-ban/moi") ? "on" : ""}`} aria-label="Tạo biên bản">
                <span className="ico"><Icon name="plus" size={24} /></span>Tạo mới
              </Link>
            )}
            <Link href="/thong-ke" className={on("/thong-ke") ? "on" : ""}><span className="ico"><Icon name="target" size={21} /></span>Tiến độ</Link>
            <button type="button" className={inMore || sheet ? "on" : ""} aria-expanded={sheet} onClick={() => setSheet(!sheet)}>
              <span className="ico"><Icon name={sheet ? "close" : "grid"} size={21} /></span>Thêm
            </button>
          </nav>
        </>
      )}
    </>
  );
}
