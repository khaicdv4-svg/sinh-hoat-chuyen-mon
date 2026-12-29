"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Entry, Member, Profile } from "@/lib/types";
import { addOpinion, decideOpinion, deleteEntry, updateEntry } from "@/app/actions";
import { fmtDateTime, memberName } from "@/lib/format";
import Composer from "@/components/Composer";

type EntryX = Entry & { author?: { full_name: string | null; email?: string } | null };

function who(p?: { full_name: string | null; email?: string } | null) {
  return p?.full_name || p?.email || "Thành viên đã rời tổ";
}

/**
 * Khung ý kiến của các thành viên. Dùng ở cuối mỗi mục lớn I–IV (gom ý kiến của mọi mục nhỏ bên trong)
 * hoặc trong một mục lẻ không thuộc phần nào.
 * Ý kiến mới được lưu vào mục đích (targetSectionId).
 */
/** Thông tin để tổ trưởng nhờ AI viết ý kiến thay thành viên chưa gửi (cuối mục lớn I–IV). */
export type FillInfo = { meetingId: string; part: string; modelId: string; missing: Member[]; skip: string[] };

export default function OpinionPanel({
  title, targetSectionId, canTarget, entries, members, myMember, me, secretary, locked, boxed = false, fill,
}: {
  title: string; targetSectionId: string | null; canTarget: boolean; entries: EntryX[]; members: Member[]; myMember: Member | null;
  me: Profile; secretary: boolean; locked: boolean; boxed?: boolean; fill?: FillInfo | null;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [writing, setWriting] = useState(false);
  const [fillOpen, setFillOpen] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [fillNote, setFillNote] = useState("");
  const [fillBusy, setFillBusy] = useState(false);

  const leader = me.role === "to_truong";
  const recorder = leader || secretary;
  const writer = me.role === "giao_vien" || me.role === "to_truong";
  // Giáo viên chỉ gửi được vào mục cho phép ý kiến; tổ trưởng, thư ký ghi được ở mọi mục
  const canOpinion = !locked && writer && !!targetSectionId && (canTarget || leader);
  const opAccepted = entries.filter((e) => e.kind === "y_kien" && e.status === "accepted");
  const opPending = entries.filter((e) => e.kind === "y_kien" && e.status === "pending");
  const opDismissed = entries.filter((e) => e.kind === "y_kien" && e.status === "dismissed");
  const memberById = (id: string | null) => members.find((m) => m.id === id) ?? null;

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) =>
    start(async () => {
      const r = await fn();
      if (!r.ok) setMsg(r.error ?? "Có lỗi.");
      else { setMsg(""); after?.(); router.refresh(); }
    });

  function openFill() {
    if (!fill) return;
    setPicked(fill.missing.filter((m) => !fill.skip.includes(m.id)).map((m) => m.id));
    setFillOpen(!fillOpen);
  }

  async function runFill() {
    if (!fill || !picked.length) return;
    setFillBusy(true); setMsg("");
    try {
      const res = await fetch("/api/ai/opinions-fill", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ meetingId: fill.meetingId, part: fill.part, memberIds: picked, modelId: fill.modelId, note: fillNote }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "AI chưa viết được.");
      setFillOpen(false); setFillNote("");
      router.refresh();
    } catch (e) { setMsg((e as Error).message); }
    setFillBusy(false);
  }

  const toFill = fill ? fill.missing.filter((m) => !fill.skip.includes(m.id)).length : 0; // không tính người chủ trì
  const showFill = toFill > 0 && leader && !locked;
  if (!(opAccepted.length || opPending.length || opDismissed.length || canOpinion || showFill)) return null;

  const name = (e: EntryX) => { const sp = memberById(e.speaker_id); return sp ? memberName(sp) : who(e.author); };
  const editBox = (e: EntryX) => (
    <div key={e.id} className="grid gap-2">
      <textarea className="input" rows={3} aria-label="Sửa ý kiến" value={editText} onChange={(x) => setEditText(x.target.value)} />
      <div className="flex gap-2">
        <button className="btn btn-primary btn-sm" disabled={pending} onClick={() => run(() => updateEntry(e.id, editText), () => setEditing(null))}>Lưu</button>
        <button className="btn btn-sm" onClick={() => setEditing(null)}>Hủy</button>
      </div>
    </div>
  );
  const tools = (e: EntryX, back = false) => (
    <span className="entry-tools">
      {back && leader && <button type="button" aria-label="Trả về chờ xử lý" title="Trả về chờ xử lý" disabled={pending} onClick={() => run(() => decideOpinion(e.id, "pending"))}>↩</button>}
      <button type="button" aria-label="Sửa ý kiến" title="Sửa" onClick={() => { setEditing(e.id); setEditText(e.body); }}>✏️</button>
      <button type="button" aria-label="Xóa ý kiến" title="Xóa" disabled={pending} onClick={() => confirm("Xóa ý kiến này?") && run(() => deleteEntry(e.id))}>🗑</button>
    </span>
  );

  return (
    <div className={boxed ? "card border-l-4 !border-l-amber-400 p-4" : "mt-3 border-t border-dashed border-[var(--line)] pt-3"}>
      <div className="flex flex-wrap items-center gap-2">
        <p className="min-w-0 flex-1 basis-40 font-semibold">💬 {title}</p>
        {showFill && (
          <button type="button" className="btn btn-sm" disabled={fillBusy} aria-expanded={fillOpen} onClick={openFill}>✨ Viết thay {toFill} người</button>
        )}
        {canOpinion && !writing && <button type="button" className="btn btn-sm btn-accent" onClick={() => setWriting(true)}>+ Góp ý</button>}
      </div>

      {showFill && fillOpen && (
        <div className="well mt-2 grid gap-2 p-3 text-sm">
          <div className="grid gap-1 sm:grid-cols-2">
            {fill!.missing.map((m) => (
              <label key={m.id} className="flex items-center gap-2 py-0.5">
                <input type="checkbox" checked={picked.includes(m.id)}
                  onChange={(e) => setPicked(e.target.checked ? [...picked, m.id] : picked.filter((x) => x !== m.id))} />
                {memberName(m)}
              </label>
            ))}
          </div>
          <input className="input" value={fillNote} onChange={(e) => setFillNote(e.target.value)} placeholder="Dặn thêm AI (có thể bỏ trống)" />
          <div className="flex gap-2">
            <button type="button" className="btn btn-primary btn-sm" disabled={fillBusy || !picked.length} onClick={runFill}>
              {fillBusy ? "AI đang viết…" : `✨ Viết ${picked.length} ý kiến`}
            </button>
            <button type="button" className="btn btn-sm" onClick={() => setFillOpen(false)}>Hủy</button>
          </div>
        </div>
      )}

      <div className="mt-2 grid gap-2">
        {opAccepted.map((e) => editing === e.id ? editBox(e) : (
          <div key={e.id} className="entry" title={fmtDateTime(e.created_at)}>
            <p className="min-w-0 flex-1 whitespace-pre-wrap break-words"><b>{name(e)}: </b>{e.body}</p>
            {!locked && recorder && tools(e, true)}
          </div>
        ))}

        {opPending.map((e) => editing === e.id ? editBox(e) : (
          <div key={e.id} className="pending" title={fmtDateTime(e.created_at)}>
            <div className="entry">
              <p className="min-w-0 flex-1 whitespace-pre-wrap break-words"><b>{name(e)}: </b>{e.body}</p>
              {!locked && (leader || e.author_id === me.id) && tools(e)}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              {leader && !locked ? (
                <>
                  <button type="button" className="btn btn-primary btn-sm" disabled={pending} onClick={() => run(() => decideOpinion(e.id, "accepted"))}>Nhận</button>
                  <button type="button" className="btn btn-sm" disabled={pending} onClick={() => run(() => decideOpinion(e.id, "dismissed"))}>Để lại</button>
                </>
              ) : <span className="badge badge-warn">Chờ tổ trưởng</span>}
              {e.source === "ai_summary" && <span className="badge badge-ai ml-auto">AI viết thay</span>}
            </div>
          </div>
        ))}

        {opDismissed.length > 0 && (
          <details className="text-sm text-gray-500">
            <summary className="cursor-pointer">Không đưa vào biên bản ({opDismissed.length})</summary>
            {opDismissed.map((e) => (
              <div key={e.id} className="entry mt-2">
                <p className="min-w-0 flex-1 whitespace-pre-wrap break-words"><b>{name(e)}: </b>{e.body}</p>
                {!locked && (leader || e.author_id === me.id) && (
                  <span className="entry-tools">
                    {leader && <button type="button" aria-label="Khôi phục" title="Khôi phục" disabled={pending} onClick={() => run(() => decideOpinion(e.id, "pending"))}>↩</button>}
                    <button type="button" aria-label="Xóa ý kiến" title="Xóa" disabled={pending} onClick={() => confirm("Xóa ý kiến này?") && run(() => deleteEntry(e.id))}>🗑</button>
                  </span>
                )}
              </div>
            ))}
          </details>
        )}
      </div>

      {canOpinion && writing && (
        <Composer
          sectionId={targetSectionId!} members={members} myMember={myMember} recorder={recorder} defaultSpeaker={myMember?.id ?? ""}
          placeholder="Ý kiến…" submitLabel={recorder ? "Lưu" : "Gửi"}
          onSubmit={(t, src, sp) => addOpinion(targetSectionId!, t, src, sp, recorder)} onClose={() => setWriting(false)}
        />
      )}
      {msg && <p className="mt-2 text-sm text-red-700">{msg}</p>}
    </div>
  );
}
