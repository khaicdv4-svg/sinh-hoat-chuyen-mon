import Link from "next/link";
import { groupByPart, partLabel } from "@/lib/format";
import type { Attendance, CalendarWeek, Entry, FileRow, Meeting, Member, Profile, Section, Template } from "@/lib/types";
import MeetingHeader from "@/components/MeetingHeader";
import SectionCard from "@/components/SectionCard";
import ExportBar from "@/components/ExportBar";
import AiAssistant from "@/components/AiAssistant";
import OpinionPanel from "@/components/OpinionPanel";
import { isOpinionPart, isVotePart, PART_OPINION_LABEL } from "@/lib/markers";
import { exportOptions } from "@/lib/export-parts";

export type MeetingViewProps = {
  id: string; meeting: Meeting; sections: Section[]; entries: Entry[]; files: FileRow[]; urls: Record<string, string>;
  profiles: Profile[]; members: Member[]; attendance: Attendance[]; calendar: CalendarWeek[]; templates: Template[];
  me: Profile; myMember: Member | null; leader: boolean; secretary: boolean; locked: boolean;
  proposals: number; pendingOpinions: number;
  models: { id: string; label: string }[] | null; defaultModelId: string;
};

/** Giao diện một biên bản. Tách khỏi trang để dùng chung và kiểm thử được. */
export default function MeetingView({
  id, meeting, sections, entries, files, urls, profiles, members, attendance, calendar, templates, me, myMember, leader, secretary, locked,
  proposals, pendingOpinions, models, defaultModelId,
}: MeetingViewProps) {
  const groups = groupByPart(sections);
  // Thanh chọn mục tạo từ chính các phần của biên bản (I, II, III…; A, B, C…)
  const navParts = groups
    .map((g, gi) => ({ g, gi }))
    .filter(({ g }) => g.part)
    .map(({ g, gi }) => {
      const label = partLabel(g.part, meeting.week_from, meeting.week_to);
      const m = label.match(/^([IVXLC]+|[A-Z])\.\s*(.*)$/);
      return { id: `phan-${gi}`, label, short: m ? `${m[1]}. ${m[2].split(/\s+/).slice(0, 3).join(" ").toLowerCase().replace(/^./, (c) => c.toUpperCase())}…` : label };
    });

  // Mục lớn I–IV còn thành viên có mặt chưa gửi ý kiến (nhắc tổ trưởng trước khi xuất)
  const absentIds = new Set(attendance.filter((x) => !x.present).map((x) => x.member_id));
  // Lựa chọn khi xuất tùy chọn: mục nào đã có nội dung thì đánh dấu sẵn
  const exportOpts = exportOptions(
    sections,
    (sec) => {
      const id0 = (sec as Section).id;
      return entries.some((e) => e.section_id === id0 && ["accepted", "merged"].includes(e.status)) || files.some((f) => f.section_id === id0);
    },
    (part) => partLabel(part, meeting.week_from, meeting.week_to),
  );
  const missingByPart = groups.filter((g) => isOpinionPart(g.part)).map((g) => {
    const ids = new Set(g.items.map(({ s }) => s.id));
    const spoke = new Set(entries.filter((e) => ids.has(e.section_id) && e.kind === "y_kien" && ["accepted", "pending", "merged"].includes(e.status)).map((e) => e.speaker_id));
    const n = members.filter((mb) => mb.active && !absentIds.has(mb.id) && mb.id !== meeting.chair_member_id && !spoke.has(mb.id)).length;
    return { part: g.part!.trim().split(".")[0], n };
  }).filter((x) => x.n > 0);

  return (
    <div>
      <Link href="/" className="text-sm text-gray-500 hover:underline">
        ← Danh sách biên bản
      </Link>
      <MeetingHeader
        meeting={meeting}
        members={members}
        attendance={attendance}
        calendar={calendar}
        leader={leader}
        secretary={secretary}
        templates={templates}
        proposals={proposals}
        pendingOpinions={pendingOpinions}
        me={me.id}
      />
      {models && <AiAssistant meetingId={id} models={models} defaultModelId={defaultModelId} />}
      {navParts.length > 1 && (
        <nav className="partnav print:hidden" aria-label="Các mục của biên bản">
          {navParts.map((n) => <a key={n.id} href={`#${n.id}`} title={n.label}>{n.short}</a>)}
        </nav>
      )}
      <div className="mt-5 grid gap-6">
        {groups.map((g, gi) => (
          <div key={gi} id={g.part ? `phan-${gi}` : undefined} className="part-anchor grid gap-3">
            {g.part && <h2 className="section-title justify-self-start uppercase tracking-wide">{partLabel(g.part, meeting.week_from, meeting.week_to)}</h2>}
            {g.items.map(({ s, no }) => (
              <SectionCard
                key={s.id}
                no={g.part && s.layout !== "list" && no > 0 ? no : null}
                section={s}
                entries={entries.filter((e) => e.section_id === s.id)}
                files={files.filter((f) => f.section_id === s.id)}
                urls={urls}
                profiles={profiles}
                members={members}
                myMember={myMember}
                me={me}
                secretary={secretary}
                locked={locked}
                meetingId={id}
                hideOpinions={isOpinionPart(g.part) || isVotePart(g.part)}
              />
            ))}
            {isOpinionPart(g.part) && (() => {
              const ids = new Set(g.items.map(({ s }) => s.id));
              const target = [...g.items].reverse().find(({ s }) => s.allow_opinions)?.s ?? g.items[g.items.length - 1]?.s;
              return (
                <OpinionPanel boxed title={`${PART_OPINION_LABEL} (mục ${g.part!.trim().split(".")[0]})`}
                  targetSectionId={target?.id ?? null} canTarget={!!target?.allow_opinions}
                  entries={entries.filter((e) => ids.has(e.section_id) && e.kind === "y_kien")}
                  members={members} myMember={myMember} me={me} secretary={secretary} locked={locked}
                  fill={leader && !locked && models ? (() => {
                    const absent = new Set(attendance.filter((x) => !x.present).map((x) => x.member_id));
                    const spoke = new Set(entries.filter((e) => ids.has(e.section_id) && e.kind === "y_kien" && ["accepted", "pending", "merged"].includes(e.status)).map((e) => e.speaker_id));
                    const missing = members.filter((mb) => mb.active && !absent.has(mb.id) && !spoke.has(mb.id));
                    return { meetingId: id, part: g.part!, modelId: defaultModelId, missing, skip: meeting.chair_member_id ? [meeting.chair_member_id] : [] };
                  })() : null}
                  emptyNote={leader ? "Chưa có ý kiến của thành viên. Khi hoàn chỉnh biên bản sẽ ghi: “Các thành viên thống nhất, không có ý kiến bổ sung.”" : undefined} />
              );
            })()}
          </div>
        ))}
        {!sections.length && <p className="text-sm text-gray-500">Biên bản chưa có đề mục nào.</p>}
      </div>
      {leader && <ExportBar options={exportOpts} meetingId={id} locked={locked} finalizedAt={meeting.finalized_at ?? null} missingOpinions={missingByPart} models={models} defaultModelId={defaultModelId} />}
    </div>
  );
}
