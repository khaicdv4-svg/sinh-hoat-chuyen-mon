import Link from "next/link";
import { isLeader, requireMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { loadNamHoc } from "@/lib/tien-do-data";
import { CHI_TIEU, demTheoMon, MON_HOC } from "@/lib/cong-van";
import type { Meeting, Member } from "@/lib/types";
import { fmtDate, memberName } from "@/lib/format";
import Icon from "@/components/Icon";
import LessonEditor from "@/components/LessonEditor";

export const dynamic = "force-dynamic";

/** Bài nghiên cứu: mỗi bài học hoặc chuyên đề làm theo hướng nghiên cứu bài học. */
export default async function Page() {
  const me = await requireMember();
  const leader = isLeader(me);
  const supabase = await createClient();
  const [{ data: ms }, { data: mem }] = await Promise.all([
    supabase.from("shcm_meetings").select("*").order("position").order("week_from"),
    supabase.from("shcm_members").select("*").order("sort_order"),
  ]);
  const meetings = (ms ?? []) as Meeting[];
  const members = (mem ?? []) as Member[];
  const { lessons } = await loadNamHoc(supabase, meetings);
  const memberById = new Map(members.map((m) => [m.id, m]));
  const meetingOptions = meetings.map((m) => ({ id: m.id, title: m.title, date: m.meeting_date, topic: m.topic }));
  const teacherOptions = members.filter((m) => m.active).map((m) => ({ id: m.id, name: memberName(m) }));

  return (
    <div className="grid gap-5">
      <header>
        <p className="eyebrow">Theo văn bản chỉ đạo</p>
        <h1 className="page-title mt-1">Bài nghiên cứu</h1>
        <p className="mt-1 max-w-3xl text-sm text-gray-600">
          Mỗi môn ít nhất {CHI_TIEU.ncbh} bài một năm học. Một bài có thể là bài học hoặc chuyên đề, miễn là làm đủ các bước:
          xây dựng bài, dạy minh họa, phân tích từ minh chứng hoạt động học của học sinh, vận dụng. Không xếp loại giờ dạy.
        </p>
      </header>

      {lessons === null ? (
        <div className="card border-l-4 !border-l-[var(--mark)] p-4 text-sm">
          <p className="font-semibold">Chưa có bảng bài nghiên cứu</p>
          <p className="mt-1">Tổ trưởng chạy migration <b>010_shcm_bai_nghien_cuu.sql</b> trong Supabase › SQL Editor rồi tải lại trang này.</p>
        </div>
      ) : (
        <>
          <section className="card p-4">
            <h2 className="card-title">Theo từng môn</h2>
            <ul className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-4">
              {demTheoMon(lessons).map((x) => (
                <li key={x.mon} className="well px-3 py-2">
                  <div className="text-sm">{x.mon}</div>
                  <div className={`text-xl font-extrabold ${x.xong >= CHI_TIEU.ncbh ? "text-[var(--ok)]" : x.tong ? "text-[var(--brand)]" : "text-[var(--mark)]"}`}>
                    {x.xong}<span className="text-sm font-semibold text-gray-500">/{CHI_TIEU.ncbh} xong</span>
                  </div>
                  {x.tong > x.xong && <div className="text-xs text-gray-500">{x.tong - x.xong} bài đang làm</div>}
                </li>
              ))}
            </ul>
          </section>

          {leader && <LessonEditor subjects={[...MON_HOC]} meetings={meetingOptions} teachers={teacherOptions} />}

          <section className="grid gap-3">
            {!lessons.length && <p className="text-sm text-gray-500">Chưa có bài nghiên cứu nào.{leader ? " Thầy bấm “Thêm bài nghiên cứu” ở trên." : ""}</p>}
            {lessons.map((l) => {
              const teacher = l.teacher_member_id ? memberById.get(l.teacher_member_id) : null;
              return (
                <article key={l.id} className="card p-4">
                  <div className="flex flex-wrap items-start gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                        {l.subject} · {l.kind === "chuyen_de" ? "Chuyên đề" : "Bài học"}
                      </p>
                      <h2 className="card-title mt-0.5">{l.title}</h2>
                      <p className="mt-0.5 text-sm text-gray-600">
                        {[teacher ? `Dạy minh họa: ${memberName(teacher)}` : "", l.class_name ? `lớp ${l.class_name}` : ""].filter(Boolean).join(", ") || "Chưa phân công người dạy minh họa"}
                      </p>
                    </div>
                    {l.xong ? <span className="pill badge-locked"><Icon name="check" size={13} />Đã xong</span> : <span className="pill badge-open">Đang làm</span>}
                  </div>
                  {l.problem && <p className="well mt-3 px-3 py-2 text-sm"><b>Vấn đề nghiên cứu:</b> {l.problem}</p>}
                  <ol className="mt-3 grid gap-1.5 sm:grid-cols-2">
                    {l.buoc.map((b) => (
                      <li key={b.ten} className="flex items-start gap-2 text-sm">
                        <Icon name={b.buoi.length ? "check" : "clock"} size={17} className={`mt-0.5 ${b.buoi.length ? "text-[var(--ok)]" : "text-gray-400"}`} />
                        <span>
                          {b.ten}
                          {b.buoi.map((m) => (
                            <Link key={m.id} href={`/bien-ban/${m.id}`} className="ml-1.5 text-[var(--brand)] underline">{m.meeting_date ? fmtDate(m.meeting_date) : m.title}</Link>
                          ))}
                        </span>
                      </li>
                    ))}
                  </ol>
                  {!l.buoi.length && <p className="mt-2 text-sm text-[var(--mark)]">Chưa gắn buổi sinh hoạt nào.</p>}
                  {l.note && <p className="mt-2 text-sm text-gray-600">{l.note}</p>}
                  {leader && (
                    <LessonEditor subjects={[...MON_HOC]} meetings={meetingOptions} teachers={teacherOptions}
                      lesson={{ id: l.id, subject: l.subject, kind: l.kind, title: l.title, problem: l.problem ?? "", teacher_member_id: l.teacher_member_id ?? "", class_name: l.class_name ?? "", note: l.note ?? "", meeting_ids: l.buoi.map((m) => m.id) }} />
                  )}
                </article>
              );
            })}
          </section>
        </>
      )}
    </div>
  );
}
