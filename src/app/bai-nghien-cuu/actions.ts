"use server";
import { revalidatePath } from "next/cache";
import { requireLeader } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

type Result = { ok: true; id?: string } | { ok: false; error: string };

export type LessonInput = {
  subject: string; kind: "bai_hoc" | "chuyen_de"; title: string; problem: string;
  teacher_member_id: string; class_name: string; note: string; meeting_ids: string[];
};

const clean = (s: string, max: number) => (s ?? "").trim().slice(0, max) || null;

function friendly(msg: string) {
  if (/shcm_lessons|relation .* does not exist/i.test(msg)) return "Chưa có bảng bài nghiên cứu. Thầy chạy migration 010 trên Supabase trước.";
  if (/row-level security|permission/i.test(msg)) return "Chỉ tổ trưởng sửa được bài nghiên cứu.";
  return msg;
}

/** Thêm hoặc sửa một bài nghiên cứu, kèm danh sách buổi sinh hoạt đã làm bài này. */
export async function saveLesson(id: string | null, input: LessonInput): Promise<Result> {
  const me = await requireLeader();
  const subject = clean(input.subject, 60);
  const title = clean(input.title, 300);
  if (!subject || subject.length < 2) return { ok: false, error: "Thầy chọn môn." };
  if (!title || title.length < 2) return { ok: false, error: "Thầy ghi tên bài học hoặc chuyên đề." };
  const row = {
    subject, title, kind: input.kind === "chuyen_de" ? "chuyen_de" : "bai_hoc",
    problem: clean(input.problem, 2000), teacher_member_id: input.teacher_member_id || null,
    class_name: clean(input.class_name, 40), note: clean(input.note, 2000), updated_at: new Date().toISOString(),
  };
  const supabase = await createClient();
  let lessonId = id;
  if (id) {
    const { error } = await supabase.from("shcm_lessons").update(row).eq("id", id);
    if (error) return { ok: false, error: friendly(error.message) };
  } else {
    const { data, error } = await supabase.from("shcm_lessons").insert({ ...row, created_by: me.id }).select("id").single();
    if (error || !data) return { ok: false, error: friendly(error?.message ?? "Không lưu được.") };
    lessonId = data.id;
  }
  // Đồng bộ các buổi đã gắn: bỏ buổi không còn chọn, thêm buổi mới chọn
  const want = Array.from(new Set(input.meeting_ids ?? [])).slice(0, 20);
  const { data: cur } = await supabase.from("shcm_lesson_meetings").select("meeting_id").eq("lesson_id", lessonId!);
  const have = new Set((cur ?? []).map((x) => x.meeting_id));
  const drop = [...have].filter((m) => !want.includes(m));
  const add = want.filter((m) => !have.has(m));
  if (drop.length) {
    const { error } = await supabase.from("shcm_lesson_meetings").delete().eq("lesson_id", lessonId!).in("meeting_id", drop);
    if (error) return { ok: false, error: friendly(error.message) };
  }
  if (add.length) {
    const { error } = await supabase.from("shcm_lesson_meetings").insert(add.map((meeting_id) => ({ lesson_id: lessonId, meeting_id })));
    if (error) return { ok: false, error: friendly(error.message) };
  }
  revalidatePath("/bai-nghien-cuu");
  revalidatePath("/thong-ke");
  revalidatePath("/");
  return { ok: true, id: lessonId! };
}

export async function deleteLesson(id: string): Promise<Result> {
  await requireLeader();
  const supabase = await createClient();
  const { error } = await supabase.from("shcm_lessons").delete().eq("id", id);
  if (error) return { ok: false, error: friendly(error.message) };
  revalidatePath("/bai-nghien-cuu");
  revalidatePath("/thong-ke");
  revalidatePath("/");
  return { ok: true };
}
