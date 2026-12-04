import type { SupabaseClient } from "@supabase/supabase-js";
import { tinhTienDo, type MeetingLite, type SectionLite, type TienDo } from "@/lib/cong-van";

const PAGE = 1000; // Supabase trả tối đa 1000 dòng mỗi lần

async function allRows<T>(q: (from: number, to: number) => PromiseLike<{ data: T[] | null }>): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; from < 20 * PAGE; from += PAGE) {
    const { data } = await q(from, from + PAGE - 1);
    const rows = data ?? [];
    out.push(...rows);
    if (rows.length < PAGE) break;
  }
  return out;
}

/** Đọc dữ liệu cả năm rồi đối chiếu với văn bản chỉ đạo. Dùng quyền của người đang đăng nhập. */
export async function loadTienDo(supabase: SupabaseClient, meetings: MeetingLite[]): Promise<TienDo> {
  const ids = meetings.map((m) => m.id);
  if (!ids.length) return tinhTienDo([], [], new Set());
  const sections = await allRows<SectionLite>((a, b) =>
    supabase.from("shcm_sections").select("id, meeting_id, key").in("meeting_id", ids).order("id").range(a, b));
  const want = sections.filter((s) => /^(ncbh_|cd_)|^(chuong_trinh|nhiem_vu|danh_gia_nv|danh_gia_cm|van_ban|kt_danh_gia|chia_se|chuyen_tiep|sinh_hoat_cum|phan_cong_tiep|van_dung|hoc_lieu_so|tai_lieu|cong_nghe_ai)$/.test(s.key));
  const filled = new Set<string>();
  // Hỏi theo từng nhóm đề mục để câu lệnh không quá dài
  for (let i = 0; i < want.length; i += 150) {
    const chunk = want.slice(i, i + 150).map((s) => s.id);
    const rows = await allRows<{ section_id: string }>((a, b) =>
      supabase.from("shcm_entries").select("section_id").in("section_id", chunk).in("status", ["accepted", "merged"]).order("id").range(a, b));
    rows.forEach((r) => filled.add(r.section_id));
  }
  return tinhTienDo(meetings, want, filled);
}
