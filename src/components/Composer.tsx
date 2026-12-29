"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Member } from "@/lib/types";
import { memberName } from "@/lib/format";
import VoiceButton from "@/components/VoiceButton";

type Source = "manual" | "ai_assisted";

/** Ô ghi dùng chung cho nội dung và ý kiến: gõ hoặc nói, AI sửa câu chữ, trả lại được bản gốc. */
export default function Composer({ sectionId, members, myMember, recorder, defaultSpeaker, placeholder, submitLabel, onSubmit, onClose }: {
  sectionId: string; members: Member[]; myMember: Member | null; recorder: boolean; defaultSpeaker: string; placeholder: string; submitLabel: string;
  onSubmit: (text: string, source: Source, speakerId: string | null) => Promise<{ ok: boolean; error?: string }>; onClose: () => void;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [text, setText] = useState("");
  const [before, setBefore] = useState<string | null>(null); // bản trước khi AI sửa
  const [speaker, setSpeaker] = useState(defaultSpeaker);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const speakerId = recorder ? speaker || null : myMember?.id ?? null;

  async function polish() {
    setBusy(true); setMsg("");
    try {
      const res = await fetch("/api/ai/opinion", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sectionId, text, speakerId }) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok || !j.text) throw new Error(j.error || "AI chưa trả lời được.");
      setBefore(text); setText(j.text);
    } catch (e) { setMsg((e as Error).message); }
    setBusy(false);
  }

  const close = () => { if (!text.trim() || confirm("Bỏ nội dung đang viết?")) onClose(); };

  const submit = () => start(async () => {
    const r = await onSubmit(text, before === null ? "manual" : "ai_assisted", speakerId);
    if (!r.ok) { setMsg(r.error ?? "Có lỗi."); return; }
    router.refresh(); onClose();
  });

  return (
    <div className="mt-3 grid gap-2">
      {recorder && (
        <select className="input !w-auto max-w-full justify-self-start !py-1 text-sm" aria-label="Người phát biểu" value={speaker} onChange={(e) => setSpeaker(e.target.value)}>
          <option value="">Nội dung chung</option>
          {members.filter((m) => m.active).map((m) => <option key={m.id} value={m.id}>{memberName(m)}</option>)}
        </select>
      )}
      <textarea className="input" rows={4} maxLength={8000} autoFocus aria-label="Nội dung" placeholder={placeholder} value={text} disabled={busy}
        onChange={(e) => { setText(e.target.value); if (!e.target.value.trim()) setBefore(null); }} />
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn-primary btn-sm" disabled={pending || busy || !text.trim()} onClick={submit}>{pending ? "Đang lưu…" : submitLabel}</button>
        <VoiceButton onText={(t) => setText((x) => (x ? `${x.trimEnd()} ${t}` : t))} onError={setMsg} />
        {before === null
          ? <button type="button" className="btn btn-sm" disabled={busy || !text.trim()} onClick={polish}>{busy ? "Đang sửa…" : "✨ Sửa câu"}</button>
          : <button type="button" className="btn btn-sm" onClick={() => { setText(before); setBefore(null); }}>↩ Bản gốc</button>}
        <button type="button" className="btn btn-sm ml-auto" onClick={close}>Đóng</button>
      </div>
      {msg && <p className="text-sm text-red-700">{msg}</p>}
    </div>
  );
}
