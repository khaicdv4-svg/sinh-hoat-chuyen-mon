"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteLesson, saveLesson, type LessonInput } from "@/app/bai-nghien-cuu/actions";
import { fmtDate } from "@/lib/format";
import Icon from "./Icon";

type Opt = { id: string; title: string; date: string | null; topic: string | null };

const EMPTY: LessonInput = { subject: "", kind: "bai_hoc", title: "", problem: "", teacher_member_id: "", class_name: "", note: "", meeting_ids: [] };

/** Thêm hoặc sửa bài nghiên cứu. Không truyền lesson thì là nút "Thêm bài nghiên cứu". */
export default function LessonEditor({ subjects, meetings, teachers, lesson }: {
  subjects: string[]; meetings: Opt[]; teachers: { id: string; name: string }[]; lesson?: LessonInput & { id: string };
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState<LessonInput>(lesson ?? EMPTY);
  const [other, setOther] = useState(!!lesson && !subjects.includes(lesson.subject));
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const set = <K extends keyof LessonInput>(k: K, v: LessonInput[K]) => setF({ ...f, [k]: v });

  if (!open) {
    return lesson ? (
      <div className="mt-3 flex gap-2">
        <button type="button" className="btn btn-sm" onClick={() => setOpen(true)}>Sửa, gắn buổi</button>
      </div>
    ) : (
      <div><button type="button" className="btn btn-primary" onClick={() => setOpen(true)}><Icon name="plus" size={18} />Thêm bài nghiên cứu</button></div>
    );
  }

  const save = () => start(async () => {
    setMsg("");
    const r = await saveLesson(lesson?.id ?? null, f);
    if (!r.ok) { setMsg(r.error); return; }
    setOpen(false);
    if (!lesson) setF(EMPTY);
    router.refresh();
  });

  return (
    <div className={lesson ? "mt-3 border-t border-[var(--line)] pt-3" : "card p-4"}>
      {!lesson && <h2 className="card-title mb-3">Thêm bài nghiên cứu</h2>}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">Môn
          {other ? (
            <input className="input mt-1" value={f.subject} placeholder="Tên môn" onChange={(e) => set("subject", e.target.value)} />
          ) : (
            <select className="input mt-1" value={f.subject} onChange={(e) => { if (e.target.value === "__khac") { setOther(true); set("subject", ""); } else set("subject", e.target.value); }}>
              <option value="">Chọn môn</option>
              {subjects.map((s) => <option key={s}>{s}</option>)}
              <option value="__khac">Môn khác…</option>
            </select>
          )}
        </label>
        <fieldset className="text-sm">
          <legend>Loại</legend>
          <div className="mt-1 flex min-h-[2.6rem] items-center gap-4">
            <label className="flex items-center gap-2"><input type="radio" className="h-5 w-5" checked={f.kind === "bai_hoc"} onChange={() => set("kind", "bai_hoc")} />Bài học</label>
            <label className="flex items-center gap-2"><input type="radio" className="h-5 w-5" checked={f.kind === "chuyen_de"} onChange={() => set("kind", "chuyen_de")} />Chuyên đề</label>
          </div>
        </fieldset>
        <label className="text-sm sm:col-span-2">Tên bài học hoặc chuyên đề
          <input className="input mt-1" value={f.title} placeholder="Ví dụ: Toán – Tìm số trung bình cộng" onChange={(e) => set("title", e.target.value)} />
        </label>
        <label className="text-sm sm:col-span-2">Vấn đề tổ muốn nghiên cứu
          <textarea className="input mt-1" rows={2} value={f.problem} placeholder="Học sinh còn lúng túng ở đâu, tổ muốn thử cách gì" onChange={(e) => set("problem", e.target.value)} />
        </label>
        <label className="text-sm">Người dạy minh họa
          <select className="input mt-1" value={f.teacher_member_id} onChange={(e) => set("teacher_member_id", e.target.value)}>
            <option value="">Chưa phân công</option>
            {teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </label>
        <label className="text-sm">Lớp dạy minh họa
          <input className="input mt-1" value={f.class_name} placeholder="Ví dụ: 4/3" onChange={(e) => set("class_name", e.target.value)} />
        </label>
      </div>

      <div className="mt-3 text-sm">
        <p>Các buổi sinh hoạt đã làm bài này <span className="text-gray-500">(thường một buổi Bước 1–2, một buổi Bước 3–4)</span></p>
        <div className="well mt-1 max-h-60 overflow-y-auto p-2">
          {meetings.map((m) => (
            <label key={m.id} className="flex min-h-10 items-center gap-2 rounded px-1 hover:bg-[var(--brand-wash)]">
              <input type="checkbox" className="h-5 w-5 shrink-0" checked={f.meeting_ids.includes(m.id)}
                onChange={(e) => set("meeting_ids", e.target.checked ? [...f.meeting_ids, m.id] : f.meeting_ids.filter((x) => x !== m.id))} />
              <span className="min-w-0">
                <span className="font-medium">{m.title}</span>
                <span className="text-gray-500">{m.date ? ` · ${fmtDate(m.date)}` : ""}{m.topic ? ` · ${m.topic}` : ""}</span>
              </span>
            </label>
          ))}
        </div>
      </div>

      <label className="mt-3 block text-sm">Ghi chú
        <input className="input mt-1" value={f.note} placeholder="Không bắt buộc" onChange={(e) => set("note", e.target.value)} />
      </label>

      {msg && <p className="mt-2 text-sm text-red-700">{msg}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="btn btn-primary" disabled={pending} onClick={save}>{pending ? "Đang lưu…" : "Lưu"}</button>
        <button type="button" className="btn" disabled={pending} onClick={() => { setOpen(false); setF(lesson ?? EMPTY); setMsg(""); }}>Hủy</button>
        {lesson && (
          <button type="button" className="btn btn-danger sm:ml-auto" disabled={pending}
            onClick={() => confirm("Xóa bài nghiên cứu này? Các biên bản vẫn giữ nguyên.") && start(async () => {
              const r = await deleteLesson(lesson.id);
              if (!r.ok) setMsg(r.error); else router.refresh();
            })}>Xóa bài</button>
        )}
      </div>
    </div>
  );
}
