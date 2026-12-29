"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteMeeting, lockMeeting, unlockMeeting } from "@/app/actions";
import { fmtDateTime } from "@/lib/format";
import Menu from "@/components/Menu";

export default function ExportBar({ meetingId, locked, finalizedAt, models, defaultModelId, missingOpinions = [] }: {
  meetingId: string; locked: boolean; finalizedAt: string | null; missingOpinions?: { part: string; n: number }[]; models: { id: string; label: string }[] | null; defaultModelId: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState("");
  const [view, setView] = useState<number | null>(null); // dấu thời gian để tải lại bản xem trước
  const [busy, setBusy] = useState<"" | "final" | "undo">("");
  const [result, setResult] = useState<{ sections: number; blanks: string[] } | null>(null);

  async function finalize(undo = false) {
    if (!undo && !confirm("AI viết lại toàn bộ biên bản cho hoàn chỉnh. Hoàn tác được. Tiếp tục?")) return;
    if (undo && !confirm("Trả lại nội dung trước khi hoàn chỉnh?")) return;
    setBusy(undo ? "undo" : "final"); setMsg(""); setResult(null);
    try {
      const res = await fetch("/api/ai/finalize", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ meetingId, modelId: defaultModelId, undo }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "AI chưa hoàn chỉnh được.");
      if (!undo) setResult({ sections: j.sections, blanks: j.blanks ?? [] });
      setView(Date.now());
      router.refresh();
    } catch (e) { setMsg((e as Error).message); }
    setBusy("");
  }
  const act = (ask: string, fn: () => Promise<{ ok: boolean; error?: string } | void>) => {
    if (!confirm(ask)) return;
    start(async () => { const r = await fn(); if (r && !r.ok) setMsg(r.error ?? "Có lỗi."); else router.refresh(); });
  };

  return (
    <div className="card mt-6 p-4 print:hidden">
      {!locked && missingOpinions.length > 0 && (
        <p className="mb-3 text-sm text-amber-900">Chưa đủ ý kiến: {missingOpinions.map((x) => `mục ${x.part} (${x.n} người)`).join(", ")}</p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {!locked && models && (
          <button type="button" className="btn btn-primary" disabled={!!busy} onClick={() => finalize(false)}>
            {busy === "final" ? "AI đang hoàn chỉnh…" : "✨ Hoàn chỉnh"}
          </button>
        )}
        <button type="button" className="btn" aria-expanded={view !== null} onClick={() => setView(view === null ? Date.now() : null)}>{view === null ? "👁 Xem trước" : "Đóng xem trước"}</button>
        <a className="btn" href={`/api/export/${meetingId}?format=docx`}>⬇ Word</a>
        <a className="btn" href={`/api/export/${meetingId}?format=pdf`} target="_blank">🖨 In, PDF</a>
        <Menu up>
          {finalizedAt && !locked && models && <button type="button" disabled={!!busy} onClick={() => finalize(true)}>↩ Hoàn tác hoàn chỉnh</button>}
          <a href={`/api/export/${meetingId}?format=zip`}>📦 Tải kèm minh chứng</a>
          <a href={`/api/export/${meetingId}?format=html`}>🌐 Tải trang web (HTML)</a>
          {locked
            ? <button type="button" disabled={pending} onClick={() => act("Mở khóa biên bản này? Việc mở khóa được ghi lại.", () => unlockMeeting(meetingId))}>🔓 Mở khóa</button>
            : <button type="button" disabled={pending} onClick={() => act("Khóa biên bản? Sau khi khóa không ai sửa được nội dung.", () => lockMeeting(meetingId))}>🔒 Khóa biên bản</button>}
          {!locked && <button type="button" className="text-red-700" disabled={pending} onClick={() => act("Xóa hẳn biên bản này cùng mọi nội dung?", () => deleteMeeting(meetingId))}>🗑 Xóa biên bản</button>}
        </Menu>
      </div>
      {result && (
        <p className="mt-3 text-sm text-green-800">
          ✓ Đã hoàn chỉnh {result.sections} mục.{result.blanks.length > 0 && <span className="text-amber-900"> Còn trống: {result.blanks.join("; ")}.</span>}
        </p>
      )}
      {!result && finalizedAt && <p className="mt-3 text-sm text-gray-500">Hoàn chỉnh lúc {fmtDateTime(finalizedAt)}</p>}
      {msg && <p className="mt-2 text-sm text-red-700">{msg}</p>}
      {view !== null && (
        <iframe key={view} title="Xem trước biên bản" src={`/api/export/${meetingId}?format=preview&t=${view}`}
          className="mt-3 h-[78vh] w-full rounded-xl border border-[var(--line)] bg-white" />
      )}
    </div>
  );
}
