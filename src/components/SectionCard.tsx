"use client";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Entry, FileRow, Member, Profile, Section } from "@/lib/types";
import {
  acceptProposal, addEntry, decideOpinion, deleteEntry, deleteFile, deleteSection, renameSection, setAssignee, updateEntry,
} from "@/app/actions";
import { createClient } from "@/lib/supabase/client";
import { AI_ACTION_LABELS, BUCKET, MAX_FILE_BYTES } from "@/lib/constants";
import { fmtDateTime, memberName, safeFileName } from "@/lib/format";
import MarkedText from "@/components/MarkedText";
import OpinionPanel from "@/components/OpinionPanel";
import Menu from "@/components/Menu";
import Composer from "@/components/Composer";

type EntryX = Entry & { author?: { full_name: string | null; email?: string } | null };
type FileX = FileRow & { uploader?: { full_name: string | null; email?: string } | null };
type Run = (fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) => void;

const PROTECTED = ["danh_gia_cm", "danh_gia_cn", "danh_gia_nv", "chuyen_tiep", "chuong_trinh", "nhiem_vu", "van_ban", "cd_noi_dung", "chia_se", "phan_cong", "ket_luan"];

function who(p?: { full_name: string | null; email?: string } | null) {
  return p?.full_name || p?.email || "Thành viên đã rời tổ";
}

function allowed(mode: string, me: Profile, assignee: string | null, secretary: boolean) {
  const writer = me.role === "giao_vien" || me.role === "to_truong";
  if (!writer) return false;
  if (me.role === "to_truong" || secretary) return true;
  if (mode === "all") return true;
  if (mode === "assigned") return assignee === me.id;
  return false;
}

export default function SectionCard({
  no, section, entries, files, urls, profiles, members, myMember, me, secretary, locked, meetingId, hideOpinions = false,
}: {
  no: number | null; section: Section; hideOpinions?: boolean; entries: EntryX[]; files: FileX[]; urls: Record<string, string>;
  profiles: Profile[]; members: Member[]; myMember: Member | null; me: Profile; secretary: boolean; locked: boolean; meetingId: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState("");
  const [aiBusy, setAiBusy] = useState("");
  const [writing, setWriting] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [editSpeaker, setEditSpeaker] = useState("");
  const [renaming, setRenaming] = useState(false);
  const [title, setTitle] = useState(section.title);
  const [preview, setPreview] = useState<FileX | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const leader = me.role === "to_truong";
  const recorder = leader || secretary; // được ghi thay người khác

  const canEntry = !locked && allowed(section.entry_editors, me, section.assignee_id, secretary);
  const canFile = !locked && section.files_mode !== "none" && allowed(section.file_editors, me, section.assignee_id, secretary);
  const accepted = entries.filter((e) => (e.kind !== "y_kien" && e.status === "accepted") || (e.kind === "y_kien" && e.status === "merged"));
  const opLabel = section.opinion_label || "Ý kiến";
  const [aiAsk, setAiAsk] = useState("");
  const [writeOpen, setWriteOpen] = useState(false);
  const importIn = useRef<HTMLInputElement>(null);
  const proposals = entries.filter((e) => e.status === "proposed" && e.kind !== "y_kien");
  const assignee = profiles.find((m) => m.id === section.assignee_id);
  const needsAssignee = section.entry_editors === "assigned" || section.file_editors === "assigned";
  const memberById = (id: string | null) => members.find((m) => m.id === id) ?? null;
  const activeMembers = members.filter((m) => m.active);

  const refresh = () => router.refresh();
  const run: Run = (fn, after) =>
    start(async () => {
      const r = await fn();
      if (!r.ok) setMsg(r.error ?? "Có lỗi.");
      else { setMsg(""); after?.(); refresh(); }
    });

  async function aiSection() {
    setAiBusy("section"); setMsg("");
    try {
      const res = await fetch("/api/ai/section", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sectionId: section.id }) });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "AI chưa trả lời được.");
      refresh();
    } catch (e) { setMsg((e as Error).message); }
    setAiBusy("");
  }

  async function aiWrite() {
    setAiBusy("write"); setMsg("");
    try {
      const res = await fetch("/api/ai/write", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sectionId: section.id, mode: "write", instruction: aiAsk }) });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "AI chưa trả lời được.");
      setWriteOpen(false); setAiAsk(""); refresh();
    } catch (e) { setMsg((e as Error).message); }
    setAiBusy("");
  }

  async function importHere(file?: File) {
    if (!file) return;
    setAiBusy("import"); setMsg("");
    try {
      if (file.size > MAX_FILE_BYTES) throw new Error("Tệp lớn hơn 50 MB.");
      const supabase = createClient();
      const path = `leader/nhap_bien_ban/${crypto.randomUUID().slice(0, 8)}-${safeFileName(file.name)}`;
      const up = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type || undefined });
      if (up.error) throw new Error("Không tải được tệp: " + up.error.message);
      const { data, error } = await supabase.from("shcm_files")
        .insert({ kind: "mau_bien_ban", meeting_id: meetingId, storage_path: path, file_name: file.name, mime_type: file.type || null, size_bytes: file.size, uploaded_by: me.id })
        .select("id").single();
      if (error || !data) throw new Error("Không ghi nhận được tệp: " + (error?.message ?? ""));
      const res = await fetch("/api/ai/write", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sectionId: section.id, mode: "import", fileId: data.id }) });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "AI chưa đọc được tệp.");
      refresh();
    } catch (e) { setMsg((e as Error).message); }
    if (importIn.current) importIn.current.value = "";
    setAiBusy("");
  }

  async function upload(list: FileList | null) {
    if (!list?.length) return;
    setUploading(true); setMsg("");
    const supabase = createClient();
    for (const file of Array.from(list)) {
      if (file.size > MAX_FILE_BYTES) { setMsg(`"${file.name}" lớn hơn 50 MB nên chưa tải lên.`); continue; }
      const path = `evidence/${meetingId}/${section.id}/${crypto.randomUUID().slice(0, 8)}-${safeFileName(file.name)}`;
      const up = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type || undefined });
      if (up.error) { setMsg(`Không tải được "${file.name}": ${up.error.message}`); continue; }
      const { error } = await supabase.from("shcm_files").insert({
        kind: "minh_chung", meeting_id: meetingId, section_id: section.id, storage_path: path,
        file_name: file.name, mime_type: file.type || null, size_bytes: file.size, uploaded_by: me.id,
      });
      if (error) { await supabase.storage.from(BUCKET).remove([path]); setMsg(`Không ghi nhận được "${file.name}": ${error.message}`); }
    }
    setUploading(false);
    if (fileInput.current) fileInput.current.value = "";
    refresh();
  }

  const isImg = (f: FileX) => f.mime_type?.startsWith("image/");
  const isVid = (f: FileX) => f.mime_type?.startsWith("video/");
  const isPdf = (f: FileX) => f.mime_type === "application/pdf" || f.file_name.toLowerCase().endsWith(".pdf");
  const isDocx = (f: FileX) => f.file_name.toLowerCase().endsWith(".docx");

  const speakerSelect = (value: string, onChange: (v: string) => void) => (
    <select className="input !w-auto max-w-full !py-1 text-sm" value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">Nội dung chung (không ghi tên)</option>
      {activeMembers.map((m) => <option key={m.id} value={m.id}>{memberName(m)}</option>)}
    </select>
  );

  const aiTask = section.ai_action !== "none" ? AI_ACTION_LABELS[section.ai_action] : undefined;
  const busyText = { section: "AI đang tổng hợp…", write: "AI đang viết…", import: "AI đang đọc tệp…" }[aiBusy];

  return (
    <section className="card p-4">
      <div className="flex items-start gap-2">
        {renaming ? (
          <div className="flex min-w-0 flex-1 flex-wrap gap-2">
            <input className="input !w-auto min-w-0 flex-1" aria-label="Tên mục" value={title} onChange={(e) => setTitle(e.target.value)} />
            <button className="btn btn-primary btn-sm" disabled={pending} onClick={() => run(() => renameSection(section.id, title, section.hint), () => setRenaming(false))}>Lưu</button>
            <button className="btn btn-sm" onClick={() => { setRenaming(false); setTitle(section.title); }}>Hủy</button>
          </div>
        ) : (
          <h3 className="min-w-0 flex-1 font-semibold leading-snug">
            {no ? `${no}. ` : ""}{section.title}
            {needsAssignee && assignee && <span className="ml-2 text-sm font-normal text-gray-500">{who(assignee)}</span>}
          </h3>
        )}
        {canEntry && !writing && !renaming && <button type="button" className="btn btn-sm shrink-0" onClick={() => setWriting(true)}>+ Ghi</button>}
        {(canFile || (leader && !locked)) && !renaming && (
          <Menu label={`Việc khác ở mục ${section.title}`}>
            {leader && !locked && <button type="button" disabled={!!aiBusy} onClick={() => setWriteOpen(true)}>✨ AI viết mục này</button>}
            {leader && !locked && aiTask && <button type="button" disabled={!!aiBusy} onClick={aiSection}>✨ {aiTask}</button>}
            {canFile && <button type="button" disabled={uploading} onClick={() => fileInput.current?.click()}>📎 Đính kèm tệp, ảnh</button>}
            {leader && !locked && <button type="button" disabled={!!aiBusy} onClick={() => importIn.current?.click()}>📄 Nhập từ Word, PDF</button>}
            {leader && !locked && needsAssignee && <button type="button" onClick={() => setAssigning(true)}>👤 Phân công</button>}
            {leader && !locked && <button type="button" onClick={() => setRenaming(true)}>✏️ Đổi tên</button>}
            {leader && !locked && !PROTECTED.includes(section.key) && (
              <button type="button" className="text-red-700" onClick={() => confirm("Xóa đề mục này cùng nội dung bên trong?") && run(() => deleteSection(section.id))}>🗑 Xóa mục</button>
            )}
          </Menu>
        )}
      </div>
      <input ref={importIn} type="file" accept=".docx,.pdf" className="hidden" onChange={(e) => importHere(e.target.files?.[0])} />
      <input ref={fileInput} type="file" multiple className="hidden" onChange={(e) => upload(e.target.files)}
        accept={section.files_mode === "viewer" ? ".pdf,.docx,.doc,.pptx,image/*" : undefined} />

      {assigning && (
        <select className="input mt-2 text-sm" aria-label="Người phụ trách" value={section.assignee_id ?? ""} disabled={pending}
          onChange={(e) => run(() => setAssignee(section.id, e.target.value || null), () => setAssigning(false))}>
          <option value="">Chưa phân công</option>
          {profiles.filter((m) => m.role === "giao_vien" || m.role === "to_truong").map((m) => <option key={m.id} value={m.id}>{m.full_name || m.email}</option>)}
        </select>
      )}

      {writeOpen && (
        <form className="mt-3 flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); aiWrite(); }}>
          <input className="input min-w-0 flex-1 basis-60" autoFocus value={aiAsk} onChange={(e) => setAiAsk(e.target.value)} placeholder="Dặn thêm AI (có thể bỏ trống)" />
          <button className="btn btn-primary btn-sm" disabled={!!aiBusy}>✨ Viết</button>
          <button type="button" className="btn btn-sm" onClick={() => setWriteOpen(false)}>Hủy</button>
        </form>
      )}
      {(busyText || uploading) && <p className="mt-2 animate-pulse text-sm font-medium text-[var(--brand)]">{busyText ?? "Đang tải tệp lên…"}</p>}

      {accepted.length > 0 && (
        <div className="mt-2 grid gap-2">
          {accepted.map((e, i) => {
            const sp = memberById(e.speaker_id);
            const mine = e.author_id === me.id;
            const canEdit = !locked && (leader || (mine && e.kind !== "y_kien"));
            return editing === e.id ? (
              <div key={e.id} className="grid gap-2">
                {recorder && speakerSelect(editSpeaker, setEditSpeaker)}
                <textarea className="input" rows={4} aria-label="Sửa nội dung" value={editText} onChange={(x) => setEditText(x.target.value)} />
                <div className="flex gap-2">
                  <button className="btn btn-primary btn-sm" disabled={pending} onClick={() => run(() => updateEntry(e.id, editText, recorder ? editSpeaker : undefined), () => setEditing(null))}>Lưu</button>
                  <button className="btn btn-sm" onClick={() => setEditing(null)}>Hủy</button>
                </div>
              </div>
            ) : (
              <div key={e.id} className="entry" title={`${who(e.author)}, ${fmtDateTime(e.created_at)}`}>
                <p className="min-w-0 flex-1 whitespace-pre-wrap break-words">
                  {section.layout === "list" && <span>{i + 1}. </span>}
                  {sp && e.kind !== "y_kien" && <b>{memberName(sp)}: </b>}
                  <MarkedText text={e.body} />
                  {e.kind === "y_kien" && <i className="text-gray-600"> (ý kiến bổ sung của {sp ? memberName(sp) : who(e.author)})</i>}
                </p>
                {canEdit && (
                  <span className="entry-tools">
                    {e.kind === "y_kien" && leader && <button type="button" aria-label="Trả về chờ xử lý" title="Trả về chờ xử lý" disabled={pending} onClick={() => run(() => decideOpinion(e.id, "pending"))}>↩</button>}
                    <button type="button" aria-label="Sửa" title="Sửa" onClick={() => { setEditing(e.id); setEditText(e.body); setEditSpeaker(e.speaker_id ?? ""); }}>✏️</button>
                    <button type="button" aria-label="Xóa" title="Xóa" disabled={pending} onClick={() => confirm("Xóa nội dung này?") && run(() => deleteEntry(e.id))}>🗑</button>
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}

      {files.length > 0 && (
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {files.map((f) => (
            <div key={f.id} className="well p-2 text-sm" title={`${who(f.uploader)}, ${fmtDateTime(f.created_at)}`}>
              {isImg(f) && urls[f.id] && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={urls[f.id]} alt={f.file_name} className="mb-2 max-h-40 w-full rounded object-cover" />
              )}
              {isVid(f) && urls[f.id] && <video src={urls[f.id]} controls preload="metadata" className="mb-2 max-h-48 w-full rounded" />}
              <div className="flex items-center gap-2">
                <span className="min-w-0 flex-1 truncate">📎 {f.file_name}</span>
                {isPdf(f) || isDocx(f)
                  ? <button type="button" className="btn btn-sm" onClick={() => setPreview(f)}>Xem</button>
                  : urls[f.id] && <a className="btn btn-sm" href={urls[f.id]} target="_blank" rel="noreferrer">Mở</a>}
                {!locked && (leader || f.uploaded_by === me.id) && (
                  <button type="button" className="entry-x" aria-label={`Xóa tệp ${f.file_name}`} disabled={pending} onClick={() => confirm("Xóa tệp này?") && run(() => deleteFile(f.id, f.storage_path))}>🗑</button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {leader && proposals.length > 0 && (
        <div className="mt-3 grid gap-2">
          {proposals.map((p) => <Proposal key={p.id} entry={p} speaker={memberById(p.speaker_id)} locked={locked} pending={pending} run={run} />)}
        </div>
      )}

      {writing && canEntry && (
        <Composer
          sectionId={section.id} members={members} myMember={myMember} recorder={recorder} defaultSpeaker={section.entry_editors === "leader" ? "" : myMember?.id ?? ""}
          placeholder={section.hint || "Nội dung của mục này…"} submitLabel="Lưu"
          onSubmit={(t, src, sp) => addEntry(section.id, t, src, sp)} onClose={() => setWriting(false)}
        />
      )}

      {!hideOpinions && section.allow_opinions && (
        <OpinionPanel title={opLabel} targetSectionId={section.id} canTarget={section.allow_opinions}
          entries={entries.filter((e) => e.kind === "y_kien")} members={members} myMember={myMember} me={me} secretary={secretary} locked={locked} />
      )}
      {msg && <p className="mt-2 text-sm text-red-700">{msg}</p>}

      {preview && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4" onClick={() => setPreview(null)}>
          <div className="flex h-[88vh] w-full max-w-4xl flex-col rounded-xl bg-white" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-2 border-b border-[var(--line)] px-4 py-2">
              <b className="min-w-0 flex-1 truncate text-sm">{preview.file_name}</b>
              {urls[preview.id] && <a className="btn btn-sm" href={urls[preview.id]} target="_blank" rel="noreferrer">Tải về</a>}
              <button className="btn btn-sm" onClick={() => setPreview(null)}>Đóng</button>
            </div>
            {isPdf(preview)
              ? <iframe src={urls[preview.id]} className="w-full flex-1" title={preview.file_name} />
              : <iframe src={`/api/files/${preview.id}/preview`} sandbox="" className="w-full flex-1" title={preview.file_name} />}
          </div>
        </div>
      )}
    </section>
  );
}

function Proposal({ entry, speaker, locked, pending, run }: {
  entry: EntryX; speaker: Member | null; locked: boolean; pending: boolean; run: Run;
}) {
  const [body, setBody] = useState(entry.body);
  const [edit, setEdit] = useState(false);
  const from = entry.source === "nhap_file" ? "Từ tệp" : entry.source === "ke_hoach" ? "Từ kế hoạch năm" : entry.source === "van_ban_moi" ? "Từ văn bản mới" : "AI soạn";
  return (
    <div className="proposal">
      {edit ? (
        <textarea className="input" aria-label="Sửa đề xuất" rows={Math.min(12, Math.max(3, body.split("\n").length + 1))} value={body} onChange={(e) => setBody(e.target.value)} />
      ) : (
        <p className="whitespace-pre-wrap break-words">{speaker && <b>{memberName(speaker)}: </b>}<MarkedText text={body} /></p>
      )}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {!locked && (
          <>
            <button type="button" className="btn btn-primary btn-sm" disabled={pending || !body.trim()} onClick={() => run(() => acceptProposal(entry.id, body))}>Nhận</button>
            {!edit && <button type="button" className="btn btn-sm" onClick={() => setEdit(true)}>Sửa</button>}
            <button type="button" className="btn btn-sm" disabled={pending} onClick={() => run(() => deleteEntry(entry.id))}>Bỏ</button>
          </>
        )}
        <span className="badge badge-ai ml-auto">{from}</span>
      </div>
    </div>
  );
}
