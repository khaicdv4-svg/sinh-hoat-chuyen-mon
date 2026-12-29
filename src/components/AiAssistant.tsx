"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { applyMeetingInfo } from "@/app/actions";
import { fmtDate, fmtTime } from "@/lib/format";
import type { MeetingInfo } from "@/lib/types";
import VoiceButton from "@/components/VoiceButton";

type Model = { id: string; label: string };
type Msg = { role: "me" | "ai"; text: string; note?: string; info?: MeetingInfo | null; applied?: boolean; error?: boolean };

const QUICK: { t: string; q: string; full?: boolean }[] = [
  { t: "Viết các mục còn trống", q: "Viết các mục còn trống", full: true },
  { t: "Còn thiếu gì?", q: "Biên bản này còn thiếu gì trước khi in?" },
  { t: "Soạn kết luận", q: "Soạn phần kết luận dựa trên những nội dung đã ghi trong biên bản." },
  { t: "Buổi trước đã thống nhất gì?", q: "Buổi trước tổ đã thống nhất những việc gì, việc nào cần theo dõi tiếp?" },
];

function infoLines(i: MeetingInfo): string[] {
  return [
    i.meeting_date && `Ngày họp: ${fmtDate(i.meeting_date)}`,
    i.meeting_time && `Bắt đầu: ${fmtTime(i.meeting_time)}`,
    i.end_time && `Kết thúc: ${fmtTime(i.end_time)}`,
    i.place && `Địa điểm: ${i.place}`,
    i.topic && `Nội dung chính: ${i.topic}`,
    i.ncbh_stage && `Giai đoạn NCBH: ${i.ncbh_stage}`,
    i.secretary && `Thư ký: ${i.secretary.name}`,
    i.absent && `Vắng: ${i.absent.map((a) => a.name + (a.reason ? ` (${a.reason})` : "")).join(", ")}`,
    i.vote_agree !== undefined && `Nhất trí: ${i.vote_agree}${i.vote_total !== undefined ? `/${i.vote_total}` : ""}`,
    i.vote_agree === undefined && i.vote_total !== undefined && `Tổng số biểu quyết: ${i.vote_total}`,
  ].filter((x): x is string => !!x);
}

/** Trợ lý AI kiểu trò chuyện, mở từ nút nổi ở góc màn hình. Mọi thứ AI soạn đều chờ tổ trưởng nhận. */
export default function AiAssistant({ meetingId, models, defaultModelId }: { meetingId: string; models: Model[]; defaultModelId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [modelId, setModelId] = useState(defaultModelId);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [voiceErr, setVoiceErr] = useState("");
  const list = useRef<HTMLDivElement>(null);

  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight }); }, [msgs, busy, open]);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [open]);

  async function send(q: string, full = false) {
    const ask = q.trim();
    if (!ask || busy) return;
    const history = msgs.filter((m) => !m.error).map((m) => ({ role: m.role, text: m.text }));
    setMsgs((m) => [...m, { role: "me", text: ask }]);
    setText(""); setVoiceErr(""); setBusy(true);
    try {
      const res = await fetch("/api/ai/assistant", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ meetingId, instruction: full ? "" : ask, full, modelId, history }),
      });
      const j = await res.json().catch(() => ({ error: "AI trả lời quá lâu. Thầy thử lại, hoặc nhờ từng mục một." }));
      if (!res.ok || j.error) throw new Error(j.error || "AI chưa trả lời được.");
      const note = [
        j.sections ? `${j.sections} mục chờ nhận` : "",
        j.opinions ? `${j.opinions} ý kiến chờ nhận` : "",
        j.marks ? `${j.marks} chỗ cần bổ sung` : "",
      ].filter(Boolean).join(" · ");
      setMsgs((m) => [...m, { role: "ai", text: j.reply, note, info: j.info }]);
      if (j.sections || j.opinions) router.refresh();
    } catch (e) {
      setMsgs((m) => [...m, { role: "ai", text: (e as Error).message, error: true }]);
      if (!full) setText(ask); // giữ lại chữ đã gõ hoặc đã nói
    }
    setBusy(false);
  }

  async function apply(i: number) {
    const info = msgs[i].info;
    if (!info) return;
    setBusy(true);
    const r = await applyMeetingInfo(meetingId, info);
    setBusy(false);
    if (r.ok) { setMsgs((m) => m.map((x, k) => (k === i ? { ...x, applied: true } : x))); router.refresh(); }
    else setMsgs((m) => [...m, { role: "ai", text: r.error, error: true }]);
  }

  if (!open) return <button type="button" className="ai-fab print:hidden" onClick={() => setOpen(true)}>✨ Nhờ AI</button>;

  return (
    <section className="ai-panel print:hidden" role="dialog" aria-label="Trợ lý AI">
      <header className="flex items-center gap-2 border-b border-[var(--line)] p-3">
        <b className="shrink-0">✨ Trợ lý</b>
        <select className="input ml-auto !w-auto min-w-0 !py-1 text-sm" aria-label="Mô hình AI" value={modelId} onChange={(e) => setModelId(e.target.value)} disabled={busy}>
          {models.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
        </select>
        <button type="button" className="btn btn-sm" aria-label="Đóng trợ lý" onClick={() => setOpen(false)}>✕</button>
      </header>

      <div ref={list} className="grid min-h-0 flex-1 content-start gap-2 overflow-y-auto p-3 text-sm" aria-live="polite">
        {msgs.map((m, i) => (
          <div key={i} className={`bubble ${m.role === "me" ? "bubble-me" : ""} ${m.error ? "!text-red-700" : ""}`}>
            <p className="whitespace-pre-wrap">{m.text}</p>
            {m.note && <p className="mt-1 text-xs font-semibold text-[var(--brand)]">{m.note}</p>}
            {m.info && (
              <div className="mt-2 border-t border-[var(--line)] pt-2">
                {infoLines(m.info).map((l) => <p key={l}>{l}</p>)}
                {m.applied
                  ? <p className="mt-1 font-semibold text-[var(--brand)]">✓ Đã ghi vào biên bản</p>
                  : <button type="button" className="btn btn-primary btn-sm mt-2" disabled={busy} onClick={() => apply(i)}>Ghi vào biên bản</button>}
              </div>
            )}
          </div>
        ))}
        {busy && <div className="bubble animate-pulse">Đang làm…</div>}
        {!msgs.length && (
          <div className="grid gap-2">
            {QUICK.map((c) => <button key={c.t} type="button" className="btn btn-sm !justify-start text-left" disabled={busy} onClick={() => send(c.q, c.full)}>{c.t}</button>)}
          </div>
        )}
      </div>

      <form className="grid gap-2 border-t border-[var(--line)] p-3" onSubmit={(e) => { e.preventDefault(); send(text); }}>
        <textarea className="input" rows={3} maxLength={15000} value={text} onChange={(e) => setText(e.target.value)}
          placeholder="Hỏi, nhờ soạn, hoặc đọc ghi chép buổi họp…" aria-label="Nhắn trợ lý" />
        {voiceErr && <p className="text-sm text-red-700">{voiceErr}</p>}
        <div className="flex items-center gap-2">
          <VoiceButton onText={(t) => setText((x) => (x ? `${x.trimEnd()} ${t}` : t))} onError={setVoiceErr} />
          <button className="btn btn-primary btn-sm ml-auto" disabled={busy || !text.trim()}>Gửi</button>
        </div>
      </form>
    </section>
  );
}
