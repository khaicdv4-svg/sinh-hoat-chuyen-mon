import Link from "next/link";
import { fmtDate, fmtTime, fmtWeekday } from "@/lib/format";
import type { Meeting } from "@/lib/types";
import { SCHOOL_NAME, TEAM_NAME } from "@/lib/constants";
import MeetingList from "@/components/MeetingList";

export type HomeViewProps = {
  meetings: Meeting[]; notes: { id: string; title: string }[]; leader: boolean; today: string; error?: string;
};

/** Giao diện trang chủ. Tách khỏi trang để dùng chung và kiểm thử được. */
export default function HomeView({ meetings, notes, leader, today, error }: HomeViewProps) {
  const next = meetings.find((m) => m.status === "open" && m.meeting_date && m.meeting_date >= today);
  return (
    <div>
      {error && <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
      <section className="hero">
        <div className="min-w-0 flex-1">
          <h1 className="hero-title">{TEAM_NAME}</h1>
          <p className="hero-school">{SCHOOL_NAME}</p>
        </div>
        {next && (
          <Link href={`/bien-ban/${next.id}`} className="hero-next">
            <span className="min-w-0">
              <span className="block text-xs opacity-85">{next.meeting_date === today ? "Họp hôm nay" : "Buổi tiếp theo"}</span>
              <b className="block leading-snug">{fmtWeekday(next.meeting_date)}, {fmtDate(next.meeting_date)}{next.meeting_time ? `, ${fmtTime(next.meeting_time)}` : ""}</b>
              {next.week_from != null && <span className="text-sm">Tuần {next.week_from}{next.week_to && next.week_to !== next.week_from ? `, ${next.week_to}` : ""}</span>}
            </span>
            <span aria-hidden className="ml-auto text-xl">›</span>
          </Link>
        )}
      </section>
      {notes.length > 0 && (
        <Link href="/thong-bao" className="mt-3 block truncate rounded-2xl bg-[var(--tint-orange)] px-4 py-2 text-sm font-semibold text-[#7a3d06]">🔔 {notes.map((n) => n.title).join(" · ")}</Link>
      )}
      <MeetingList meetings={meetings} today={today} nextId={next?.id} leader={leader} />
    </div>
  );
}
