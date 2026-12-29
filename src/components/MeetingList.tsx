"use client";
import Link from "next/link";
import { useState } from "react";
import { fmtDate } from "@/lib/format";
import type { Meeting } from "@/lib/types";

const TABS = [["open", "Đang làm"], ["done", "Đã khóa"], ["all", "Tất cả"]] as const;
const tokens = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);

/** Danh sách biên bản: lọc theo trạng thái, tìm theo tên, tuần, nội dung. */
export default function MeetingList({ meetings, today, nextId, leader }: { meetings: Meeting[]; today: string; nextId?: string; leader: boolean }) {
  const [tab, setTab] = useState<(typeof TABS)[number][0]>("open");
  const [q, setQ] = useState("");
  const words = tokens(q);
  const shown = meetings.filter((m) => {
    if (words.length) { const hay = tokens(`${m.title} ${m.topic ?? ""} ${fmtDate(m.meeting_date)}`); return words.every((w) => hay.some((h) => (/^\d+$/.test(w) ? Number(h) === Number(w) : h.startsWith(w)))); }
    return tab === "all" || (tab === "done") === (m.status === "locked");
  });

  return (
    <section className="listcard mt-4">
      <div className="flex flex-wrap items-center gap-2 pb-2">
        <div className="chips" role="group" aria-label="Lọc biên bản">
          {TABS.map(([k, t]) => <button key={k} type="button" aria-pressed={tab === k && !words.length} onClick={() => { setTab(k); setQ(""); }}>{t}</button>)}
        </div>
        <input type="search" className="input !w-auto min-w-0 flex-1 basis-32 !py-1.5 text-sm" placeholder="Tìm…" aria-label="Tìm biên bản" value={q} onChange={(e) => setQ(e.target.value)} />
        {leader && <Link href="/bien-ban/moi" className="btn btn-primary btn-sm">+ Tạo mới</Link>}
      </div>
      {shown.map((m) => {
        const late = m.status === "open" && m.meeting_date && m.meeting_date < today;
        return (
          <Link key={m.id} href={`/bien-ban/${m.id}`} className="listrow">
            <span className="min-w-0">
              <span className="block font-semibold leading-snug">{m.title}</span>
              <span className="text-sm text-gray-500">{m.meeting_date ? fmtDate(m.meeting_date) : "Chưa định ngày"}{m.topic ? ` · ${m.topic}` : ""}</span>
            </span>
            {m.id === nextId ? <span className="pill badge-open">Sắp họp</span> : late ? <span className="pill badge-warn">Chưa khóa</span> : m.status === "locked" ? <span className="pill badge-locked">Đã khóa</span> : null}
          </Link>
        );
      })}
      {!shown.length && <p className="py-4 text-center text-sm text-gray-500">Không có biên bản nào.</p>}
    </section>
  );
}
