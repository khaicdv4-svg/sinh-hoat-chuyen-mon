"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { TU_LIEU } from "@/lib/constants";

/** Tiêu đề và bốn thẻ chung của phần Tư liệu. */
export default function TuLieuTabs() {
  const path = usePathname();
  return (
    <div className="mb-4">
      <h1 className="mb-2 text-xl font-bold">Tư liệu</h1>
      <nav className="chips" aria-label="Tư liệu">
        {TU_LIEU.map((t) => <Link key={t.href} href={t.href} aria-current={path.startsWith(t.href) ? "page" : undefined}>{t.label}</Link>)}
      </nav>
    </div>
  );
}
