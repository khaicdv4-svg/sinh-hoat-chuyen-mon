import Link from "next/link";
import { fmtDate, fmtTime, fmtWeekday } from "@/lib/format";
import type { Meeting } from "@/lib/types";
import { SCHOOL_NAME, SCHOOL_YEAR, TEAM_NAME } from "@/lib/constants";
import { CHI_TIEU, type TienDo } from "@/lib/cong-van";
import Icon from "@/components/Icon";

export type ListFilter = "tat-ca" | "mo" | "khoa";

export type HomeViewProps = {
  meetings: Meeting[]; notes: { id: string; title: string }[]; leader: boolean; today: string; error?: string;
  waiting?: { opinions: number; proposals: number }; tienDo?: TienDo; filter?: ListFilter; greet?: string;
  /** Số bài nghiên cứu theo môn; null khi chưa có bảng bài nghiên cứu */
  mon?: { mon: string; xong: number; tong: number }[] | null;
};

const weeks = (m: Meeting) => (m.week_from != null ? `Tuần ${m.week_from}${m.week_to && m.week_to !== m.week_from ? ` + ${m.week_to}` : ""}` : "");

/** Trang Tổng quan. Tách khỏi trang để dùng chung và kiểm thử được. */
export default function HomeView({ meetings, notes, leader, today, error, waiting, tienDo, filter = "tat-ca", greet, mon }: HomeViewProps) {
  const next = meetings.find((m) => m.status === "open" && m.meeting_date && m.meeting_date >= today);
  const overdue = meetings.filter((m) => m.status === "open" && m.meeting_date && m.meeting_date < today);
  const shown = meetings.filter((m) => (filter === "mo" ? m.status === "open" : filter === "khoa" ? m.status === "locked" : true));
  const regular = shown.filter((m) => m.kind === "sinh_hoat");
  const other = shown.filter((m) => m.kind !== "sinh_hoat");
  const lockedCount = meetings.filter((m) => m.kind === "sinh_hoat" && m.status === "locked").length;
  const total = meetings.filter((m) => m.kind === "sinh_hoat").length;

  const row = (m: Meeting) => {
    const late = m.meeting_date && m.meeting_date < today && m.status === "open";
    const locked = m.status === "locked";
    const badge = m.id === next?.id ? <span className="pill badge-open">Sắp họp</span>
      : late ? <span className="pill badge-warn">Chưa khóa</span>
      : locked ? <span className="pill badge-locked"><Icon name="lock" size={12} />Đã khóa</span>
      : <span className="pill badge-open">Đang mở</span>;
    // Tên biên bản đã có số tuần thì dòng phụ chỉ ghi chủ đề
    const sub = [m.title.includes(weeks(m).replace("Tuần ", "")) ? "" : weeks(m), m.topic].filter(Boolean).join(" · ");
    return (
      <Link key={m.id} href={`/bien-ban/${m.id}`} className="listrow">
        <span className={`docicon ${locked ? "docicon-locked" : late ? "docicon-late" : ""}`}>
          {m.week_from != null ? <span className="weekno">{m.week_from}</span> : <Icon name="file" size={18} />}
        </span>
        <div className="min-w-0">
          <div className="font-semibold leading-snug">{m.title}</div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-gray-500">
            <span className="sm:hidden">{badge}</span>
            {sub && <span className="min-w-0 truncate">{sub}</span>}
            <span className="sm:hidden">{m.meeting_date ? fmtDate(m.meeting_date) : "Chưa định ngày"}</span>
          </div>
        </div>
        <div className="hidden text-sm text-gray-600 sm:block" title={m.meeting_date ? fmtWeekday(m.meeting_date) : undefined}>{m.meeting_date ? fmtDate(m.meeting_date) : "Chưa định ngày"}</div>
        <div className="hidden sm:block">{badge}</div>
        <span className="hidden text-gray-400 sm:block"><Icon name="chevron" size={18} /></span>
      </Link>
    );
  };

  // Việc cần làm: chỉ hiện việc thật sự đang chờ
  const todos: { icon: "alert" | "message" | "sparkles" | "bell" | "check"; tone: string; text: React.ReactNode; href: string }[] = [];
  if (leader && overdue.length) todos.push({ icon: "alert", tone: "tick-mark", href: `/bien-ban/${overdue[0].id}`, text: <><b>{overdue.length} biên bản</b> đã qua ngày họp mà chưa khóa</> });
  if (leader && waiting?.opinions) todos.push({ icon: "message", tone: "tick-brand", href: next ? `/bien-ban/${next.id}` : "/", text: <><b>{waiting.opinions} ý kiến</b> thành viên chờ thầy xem</> });
  if (leader && waiting?.proposals) todos.push({ icon: "sparkles", tone: "tick-brand", href: next ? `/bien-ban/${next.id}` : "/", text: <><b>{waiting.proposals} đề xuất của AI</b> (khung tím) chưa nhận</> });
  if (notes.length) todos.push({ icon: "bell", tone: "tick-brand", href: "/thong-bao", text: <><b>{notes.length} thông báo mới:</b> {notes[0].title}</> });
  if (!leader && next) todos.push({ icon: "message", tone: "tick-brand", href: `/bien-ban/${next.id}`, text: <>Gửi ý kiến cho <b>{next.title}</b> trước buổi họp</> });

  const chip = (key: ListFilter, label: string) => (
    <Link key={key} href={key === "tat-ca" ? "/#danh-sach" : `/?xem=${key}#danh-sach`} scroll={false} className={`chip ${filter === key ? "chip-on" : ""}`}>{label}</Link>
  );

  const nhomCo = tienDo ? tienDo.nhom.filter((n) => n.buoi.length > 0).length : 0;

  return (
    <div>
      {error && <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}

      <header className="mb-4">
        <p className="eyebrow">{TEAM_NAME} · Năm học {SCHOOL_YEAR}</p>
        <h1 className="page-title mt-1">{greet ? `Chào ${greet}` : "Sổ sinh hoạt chuyên môn"}</h1>
        <p className="mt-0.5 text-sm text-gray-500">{SCHOOL_NAME}</p>
      </header>

      <div className="home-grid">
          {next ? (
            <section className="next-card [grid-area:next]">
              <p className="eyebrow !text-white/75">Buổi sinh hoạt tiếp theo</p>
              <p className="when mt-1">{fmtWeekday(next.meeting_date)}, {fmtDate(next.meeting_date)}{next.meeting_time ? ` · ${fmtTime(next.meeting_time)}` : ""}</p>
              <p className="mt-1 font-semibold">{next.title}{next.topic ? ` · ${next.topic}` : ""}</p>
              <p className="mt-1 flex items-center gap-1.5 text-sm text-white/85">
                <Icon name={next.format === "truc_tuyen" ? "video" : "pin"} size={16} />
                {next.format === "truc_tuyen" ? `Trực tuyến${next.online_platform ? ` qua ${next.online_platform}` : ""}` : next.place || "Chưa ghi địa điểm"}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link href={`/bien-ban/${next.id}`} className="btn btn-onbrand">Mở biên bản</Link>
                {next.format === "truc_tuyen" && next.online_link && (
                  <a href={next.online_link} target="_blank" rel="noopener noreferrer" className="btn btn-ghost-light"><Icon name="video" size={17} />Vào phòng họp</a>
                )}
                {leader && <Link href="/lich-sinh-hoat" className="btn btn-ghost-light">Đổi lịch, hình thức</Link>}
              </div>
            </section>
          ) : (
            <section className="card p-4 [grid-area:next]">
              <p className="card-title">Chưa có buổi họp sắp tới</p>
              <p className="mt-1 text-sm text-gray-600">{leader ? "Thầy đặt ngày họp ở Lịch sinh hoạt hoặc tạo biên bản mới." : "Tổ trưởng chưa đặt ngày cho buổi tiếp theo."}</p>
            </section>
          )}

          <section id="danh-sach" className="listcard min-w-0 scroll-mt-20 [grid-area:list]">
            <div className="listhead">
              <h2>Biên bản cả năm</h2>
              <span className="text-sm text-gray-500">{lockedCount}/{total} đã khóa</span>
              <div className="chips w-full sm:ml-auto sm:w-auto">
                {chip("tat-ca", "Tất cả")}{chip("mo", "Đang mở")}{chip("khoa", "Đã khóa")}
              </div>
            </div>
            <div>{regular.map(row)}</div>
            {!regular.length && <p className="py-4 text-sm text-gray-500">Không có biên bản nào ở mục này.</p>}
            {other.length > 0 && (
              <>
                <h3 className="mb-1 mt-5 text-sm font-bold uppercase tracking-wide text-gray-500">Biên bản khác</h3>
                <div>{other.map(row)}</div>
              </>
            )}
          </section>

          <div className="home-side">
          <section className="card min-w-0 p-4 hs-todo">
            <h2 className="card-title">Việc cần làm</h2>
            <div className="mt-2">
              {todos.length === 0 && (
                <div className="todo"><span className="tick tick-ok"><Icon name="check" size={18} /></span><p className="pt-1 text-sm">Không có việc nào đang chờ.</p></div>
              )}
              {todos.map((t, i) => (
                <Link key={i} href={t.href} className="todo hover:bg-[var(--brand-wash)]">
                  <span className={`tick ${t.tone}`}><Icon name={t.icon} size={18} /></span>
                  <p className="pt-1 text-sm leading-snug">{t.text}</p>
                </Link>
              ))}
            </div>
          </section>

          {tienDo && (
            <Link href="/thong-ke" className="card block min-w-0 p-4 hs-progress">
              <div className="flex items-center justify-between gap-2">
                <h2 className="card-title">Bám văn bản chỉ đạo</h2>
                <Icon name="chevron" size={18} className="text-gray-400" />
              </div>
              <div className="mt-3 grid gap-3 text-sm">
                {mon
                  ? <Meter label={`Môn đủ ${CHI_TIEU.ncbh} bài nghiên cứu`} value={mon.filter((x) => x.xong >= CHI_TIEU.ncbh).length} target={mon.length} />
                  : <Meter label="Nghiên cứu bài học hoàn thành" value={tienDo.ncbhXong} target={CHI_TIEU.ncbh} />}
                <Meter label="Sinh hoạt cụm chuyên môn" value={tienDo.cum.length} target={CHI_TIEU.cum} />
                <Meter label="Nhóm nội dung đã sinh hoạt" value={nhomCo} target={5} />
              </div>
            </Link>
          )}

          <div className="fn-grid !grid-cols-2 hs-quick">
            <Link href="/lich-sinh-hoat" className="fn-card"><span className="fn-icon"><Icon name="calendar" size={18} /></span><span className="fn-title">Lịch sinh hoạt</span></Link>
            <Link href="/thong-bao" className="fn-card"><span className="fn-icon"><Icon name="bell" size={18} /></span><span className="fn-title">Thông báo</span></Link>
          </div>
          </div>
      </div>
    </div>
  );
}

function Meter({ label, value, target }: { label: string; value: number; target: number }) {
  const done = value >= target;
  return (
    <div>
      <div className="mb-1 flex justify-between gap-2"><span>{label}</span><b className={done ? "text-[var(--ok)]" : ""}>{value}/{target}</b></div>
      <div className={`meter ${done ? "meter-done" : ""}`}><span style={{ width: `${Math.min(100, (value / target) * 100)}%` }} /></div>
    </div>
  );
}
