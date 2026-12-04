"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteMeeting, lockMeeting, unlockMeeting } from "@/app/actions";
import { fmtDateTime } from "@/lib/format";
import type { ExportOption } from "@/lib/export-parts";

export default function ExportBar({ meetingId, locked, finalizedAt, models, defaultModelId, missingOpinions = [], options = [] }: {
  options?: ExportOption[]; meetingId: string; locked: boolean; finalizedAt: string | null; missingOpinions?: { part: string; n: number }[]; models: { id: string; label: string }[] | null; defaultModelId: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState("");
  const [view, setView] = useState<number | null>(null); // dấu thời gian để tải lại bản xem trước
  const [busy, setBusy] = useState<"" | "final" | "undo">("");
  const [result, setResult] = useState<{ sections: number; blanks: string[] } | null>(null);
  // Xuất đầy đủ hoặc chỉ các mục lớn được tích. Mặc định tích sẵn các mục đã có nội dung.
  const [mode, setMode] = useState<"full" | "pick">("full");
  const [picked, setPicked] = useState<string[]>(() => {
    const has = options.filter((o) => o.hasContent).map((o) => o.code);
    return has.length ? has : options.map((o) => o.code);
  });
  const partsQ = mode === "pick" ? `&parts=${encodeURIComponent(options.filter((o) => picked.includes(o.code)).map((o) => o.code).join(","))}` : "";
  const nothing = mode === "pick" && picked.length === 0;
  const url = (format: string) => `/api/export/${meetingId}?format=${format}${partsQ}`;

  async function finalize(undo = false) {
    if (!undo && !confirm("AI sẽ rà soát toàn bộ biên bản: gộp các đề xuất, bỏ ghi chú thiếu thông tin và chỗ chấm trống, viết lại câu chữ cho hoàn chỉnh. Nội dung cũ được giữ để hoàn tác. Tiếp tục?")) return;
    if (undo && !confirm("Trả lại nội dung trước khi hoàn chỉnh? Bản hoàn chỉnh sẽ chuyển thành khung tím để thầy xem.")) return;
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
  return (
    <div className="card mt-6 p-4 print:hidden">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn-accent btn-lg" onClick={() => setView(view === null ? Date.now() : null)}>
          {view === null ? "👁 Xem trước nội dung biên bản" : "Đóng xem trước"}
        </button>
        {!locked && models && !finalizedAt && (
          <button type="button" className="btn btn-primary btn-lg" disabled={!!busy} onClick={() => finalize(false)}>
            {busy === "final" ? "AI đang hoàn chỉnh (1–2 phút)…" : "✨ Hoàn chỉnh biên bản"}
          </button>
        )}
        {view !== null && (
          <>
            <button type="button" className="btn btn-sm" onClick={() => setView(Date.now())}>Tải lại</button>
            <a className="btn btn-sm" href={url("preview")} target="_blank">Mở cửa sổ riêng</a>
          </>
        )}
      </div>
      {!locked && missingOpinions.length > 0 && (
        <p className="mt-2 text-sm text-amber-900">
          Còn thành viên chưa gửi ý kiến: {missingOpinions.map((x) => `mục ${x.part} (${x.n} người)`).join(", ")}. Thầy kéo lên khung ý kiến cuối mỗi mục, bấm “🤖 AI viết ý kiến thay thành viên chưa gửi” trước khi hoàn chỉnh và xuất.
        </p>
      )}
      {finalizedAt && (
        <p className="mt-2 text-sm text-green-800">
          Đã hoàn chỉnh lúc {fmtDateTime(finalizedAt)}. Bản xuất không còn ghi chú đỏ và chỗ chấm trống.
          {!locked && models && (
            <button type="button" className="ml-2 underline" disabled={!!busy} onClick={() => finalize(true)}>
              {busy === "undo" ? "Đang hoàn tác…" : "Hoàn tác"}
            </button>
          )}
        </p>
      )}
      {result && (
        <div className="mt-2 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">
          <p>AI đã hoàn chỉnh {result.sections} mục. Thầy đọc lại bản xem trước bên dưới trước khi xuất.</p>
          {result.blanks.length > 0 && (
            <p className="mt-1 text-amber-900">Thông tin buổi họp còn trống nên bản in lược bỏ: {result.blanks.join("; ")}. Thầy điền ở phần thông tin buổi họp nếu muốn ghi rõ.</p>
          )}
        </div>
      )}
      {view !== null && (
        <>
          <p className="mt-2 text-xs text-gray-500">
            Đây là bản đúng bố cục sẽ xuất ra Word. Chỉ gồm nội dung đã nhận, các khung tím chưa nhận sẽ chưa hiện.
            {!finalizedAt && " Chữ đỏ là chỗ còn thiếu, bấm “Hoàn chỉnh biên bản” để AI xử lý."}
          </p>
          <iframe key={view} title="Xem trước biên bản" src={`${url("preview")}&t=${view}`}
            className="mt-2 h-[78vh] w-full rounded-xl border border-[var(--line)] bg-white" />
        </>
      )}
      <p className="mt-4 text-sm font-semibold text-gray-700">Xuất và in biên bản</p>
      {options.length > 0 && (
        <fieldset className="well mt-2 p-3">
          <legend className="sr-only">Phạm vi xuất</legend>
          <div className="flex flex-wrap gap-x-5 gap-y-1">
            <label className="flex min-h-10 items-center gap-2 font-medium">
              <input type="radio" name="xuat" className="h-5 w-5" checked={mode === "full"} onChange={() => { setMode("full"); setView((v) => (v === null ? v : Date.now())); }} />
              Xuất đầy đủ
            </label>
            <label className="flex min-h-10 items-center gap-2 font-medium">
              <input type="radio" name="xuat" className="h-5 w-5" checked={mode === "pick"} onChange={() => { setMode("pick"); setView((v) => (v === null ? v : Date.now())); }} />
              Xuất tùy chọn
            </label>
          </div>
          {mode === "pick" && (
            <div className="mt-2 grid gap-1">
              {options.map((o) => (
                <label key={o.code} className="flex min-h-10 items-start gap-2 text-sm">
                  <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0" checked={picked.includes(o.code)}
                    onChange={(e) => { setPicked(e.target.checked ? [...picked, o.code] : picked.filter((x) => x !== o.code)); setView((v) => (v === null ? v : Date.now())); }} />
                  <span>{o.label}{!o.hasContent && <span className="text-gray-500"> (chưa có nội dung)</span>}</span>
                </label>
              ))}
              <p className="text-xs text-gray-500">Phần thành phần tham dự và mục Biểu quyết, kết luận luôn có. Các mục lớn được đánh số lại cho liền mạch.</p>
              {nothing && <p className="text-sm text-[var(--mark)]">Thầy tích ít nhất một mục.</p>}
            </div>
          )}
        </fieldset>
      )}
      <div className={`mt-2 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center ${nothing ? "pointer-events-none opacity-50" : ""}`}>
        <a className="btn btn-sm" href={url("docx")}>Xuất Word</a>
        <a className="btn btn-sm" href={url("html")}>Tải HTML</a>
        <a className="btn btn-sm" href={url("pdf")} target="_blank">Xuất PDF / In</a>
        <a className="btn btn-sm" href={url("zip")}>Tải trọn gói (có minh chứng)</a>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
        {!locked ? (
          <button className="btn btn-sm" disabled={pending}
            onClick={() => confirm("Khóa biên bản? Sau khi khóa không ai sửa được nội dung.") && start(async () => { const r = await lockMeeting(meetingId); if (r && !r.ok) setMsg(r.error ?? "Có lỗi."); else router.refresh(); })}>
            Khóa biên bản
          </button>
        ) : (
          <button className="btn btn-sm" disabled={pending}
            onClick={() => confirm("Mở khóa biên bản này? Việc mở khóa được ghi lại.") && start(async () => { const r = await unlockMeeting(meetingId); if (r && !r.ok) setMsg(r.error ?? "Có lỗi."); else router.refresh(); })}>
            Mở khóa
          </button>
        )}
        {!locked && (
          <button className="btn btn-sm btn-danger sm:ml-auto" disabled={pending}
            onClick={() => confirm("Xóa hẳn biên bản này cùng mọi nội dung?") && start(async () => { const r = await deleteMeeting(meetingId); if (r && !r.ok) setMsg(r.error ?? "Có lỗi."); })}>
            Xóa biên bản
          </button>
        )}
      </div>
      {msg && <p className="mt-2 text-sm text-red-700">{msg}</p>}
    </div>
  );
}
