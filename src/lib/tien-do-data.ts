import type { SupabaseClient } from "@supabase/supabase-js";
import { tinhBai, tinhTienDo, type LessonRow, type LessonView, type MeetingLite, type SectionLite, type TienDo } from "@/lib/cong-van";

const PAGE = 1000; // Supabase trả tối đa 1000 dòng mỗi lần
const KEY_RE = /^(ncbh_|cd_)|^(chuong_trinh|nhiem_vu|danh_gia_nv|danh_gia_cm|van_ban|kt_danh_gia|chia_se|chuyen_tiep|sinh_hoat_cum|phan_cong_tiep|van_dung|hoc_lieu_so|tai_lieu|cong_nghe_ai)$/;

async function allRows<T>(q: (from: number, to: number) => PromiseLike<{ data: T[] | null; error?: unknown }>): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; from < 20 * PAGE; from += PAGE) {
    const { data } = await q(from, from + PAGE - 1);
    const rows = data ?? [];
    out.push(...rows);
    if (rows.length < PAGE) break;
  }
  return out;
}

/** Các đề mục cần để đối chiếu, và đề mục nào đã có nội dung được nhận. */
async function loadFilled(supabase: SupabaseClient, meetingIds: string[]) {
  if (!meetingIds.length) return { sections: [] as SectionLite[], filled: new Set<string>() };
  const all = await allRows<SectionLite>((a, b) =>
    supabase.from("shcm_sections").select("id, meeting_id, key").in("meeting_id", meetingIds).order("id").range(a, b));
  const sections = all.filter((s) => KEY_RE.test(s.key));
  const filled = new Set<string>();
  // Hỏi theo từng nhóm đề mục để câu lệnh không quá dài
  for (let i = 0; i < sections.length; i += 150) {
    const chunk = sections.slice(i, i + 150).map((s) => s.id);
    const rows = await allRows<{ section_id: string }>((a, b) =>
      supabase.from("shcm_entries").select("section_id").in("section_id", chunk).in("status", ["accepted", "merged"]).order("id").range(a, b));
    rows.forEach((r) => filled.add(r.section_id));
  }
  return { sections, filled };
}

/**
 * Đọc dữ liệu cả năm rồi đối chiếu với văn bản chỉ đạo. Dùng quyền của người đang đăng nhập.
 * lessons = null khi chưa chạy migration 010 (chưa có bảng bài nghiên cứu).
 */
export async function loadNamHoc(supabase: SupabaseClient, meetings: MeetingLite[]): Promise<{ tienDo: TienDo; lessons: LessonView[] | null }> {
  const [{ data: ls, error }, { data: links }] = await Promise.all([
    supabase.from("shcm_lessons").select("*").order("subject").order("created_at"),
    supabase.from("shcm_lesson_meetings").select("lesson_id, meeting_id"),
  ]);
  const { sections, filled } = await loadFilled(supabase, meetings.map((m) => m.id));
  const tienDo = tinhTienDo(meetings.filter((m) => m.kind === "sinh_hoat"), sections, filled);
  if (error) return { tienDo, lessons: null };
  const byId = new Map(meetings.map((m) => [m.id, m]));
  const lessons = ((ls ?? []) as LessonRow[]).map((l) => {
    const linked = (links ?? []).filter((x) => x.lesson_id === l.id).map((x) => byId.get(x.meeting_id)).filter((m): m is MeetingLite => !!m)
      .sort((a, b) => (a.meeting_date ?? "").localeCompare(b.meeting_date ?? ""));
    return tinhBai(l, linked, sections, filled);
  });
  return { tienDo, lessons };
}

/** Giữ cho các trang cũ. */
export async function loadTienDo(supabase: SupabaseClient, meetings: MeetingLite[]): Promise<TienDo> {
  return (await loadNamHoc(supabase, meetings)).tienDo;
}
