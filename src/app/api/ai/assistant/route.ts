import { aiGuard, askTool, errorResponse, SYSTEM_BASE, withSkill, AiError } from "@/lib/ai";
import { buildContext } from "@/lib/ai-context";
import { FORMS_RULE, loadFormsText, loadSourcesText } from "@/lib/ai-sources";
import { FORMAT_LABELS } from "@/lib/constants";
import { fmtDate, fmtTime, fmtWeekday, memberName, partLabel, todayVN } from "@/lib/format";

export const maxDuration = 300;

type Out = {
  tra_loi: string;
  muc?: { key: string; dong: string[] }[];
  y_kien?: { thanh_vien: string; key: string; noi_dung: string }[];
  thong_tin?: {
    meeting_date?: string; meeting_time?: string; end_time?: string; place?: string; topic?: string; ncbh_stage?: string;
    thu_ky?: string; vang?: { thanh_vien: string; ly_do?: string }[]; vote_agree?: number; vote_total?: number;
  };
};

const norm = (x: string) =>
  x.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase().replace(/^(thay|co)\s+/, "").replace(/\s+/g, " ").trim();
const okDate = (x?: string) => (x && /^\d{4}-\d{2}-\d{2}$/.test(x) && !Number.isNaN(Date.parse(x)) ? x : undefined);
const okTime = (x?: string) => (x && /^([01]\d|2[0-3]):[0-5]\d$/.test(x) ? x : undefined);
const okText = (x?: string) => x?.trim().slice(0, 300) || undefined;
const okNum = (x?: number) => (Number.isInteger(x) && x! >= 0 && x! <= 200 ? x : undefined);

/** Giờ, thứ, ngày hiện tại theo giờ Việt Nam. */
function nowVN() {
  const now = new Date();
  const time = new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit", hour12: false }).format(now);
  return { date: todayVN(), time };
}

const cleanLine = (s: string) => s.replace(/^[\s\-–—•*·]+/, "").replace(/\*\*/g, "").replace(/\s+/g, " ").trim();
/** Đưa mọi kiểu ghi chú thiếu thông tin về đúng dạng [Cần bổ sung: …] để giao diện tô đỏ. */
const normMark = (s: string) => s.replace(/[[(]\s*(?:cần bổ sung|thiếu thông tin|chưa có thông tin)\s*[:：-]?\s*([^\])]*)[\])]/gi, "[Cần bổ sung: $1]").replace(/[.…]{4,}/g, "[Cần bổ sung: điền thông tin]");

/**
 * Trợ lý AI của tổ trưởng, kiểu trò chuyện: trả lời câu hỏi về biên bản, soạn nội dung cho các mục,
 * xếp ghi chép thô (gõ hoặc đọc bằng giọng nói) vào đúng mục, đúng người.
 * full = true: viết mọi mục còn trống. Mọi kết quả chỉ là đề xuất, tổ trưởng xem rồi mới nhận.
 */
export async function POST(req: Request) {
  try {
    const { meetingId, instruction, full, modelId, history } = (await req.json()) as {
      meetingId?: string; instruction?: string; full?: boolean; modelId?: string; history?: { role: string; text: string }[];
    };
    if (!full && !instruction?.trim()) throw new AiError("Thầy ghi việc cần AI làm.");
    if (!meetingId) throw new AiError("Thiếu biên bản.");
    const g = await aiGuard({ leaderOnly: true });
    // Dùng đúng model tổ trưởng chọn ở đầu biên bản cho lần này
    if (modelId && g.ai.models.some((m) => m.id === modelId)) g.ai = { ...g.ai, defaultId: modelId, routes: {} };

    const sb = g.supabase;
    const { data: meeting } = await sb.from("shcm_meetings").select("*").eq("id", meetingId).maybeSingle();
    if (!meeting) throw new AiError("Không tìm thấy biên bản.", 404);
    if (meeting.status === "locked") throw new AiError("Biên bản đã khóa.", 409);

    const [{ data: secs }, { data: roster }, { data: att }, { data: cal }] = await Promise.all([
      sb.from("shcm_sections").select("id, key, title, hint, part, position, layout, entry_editors, allow_opinions").eq("meeting_id", meetingId).order("position"),
      sb.from("shcm_members").select("id, honorific, full_name, active"),
      sb.from("shcm_attendance").select("member_id, present, reason").eq("meeting_id", meetingId),
      sb.from("shcm_calendar").select("week_no, week_start, note").order("week_no"),
    ]);
    const sections = secs ?? [];
    if (!sections.length) throw new AiError("Biên bản chưa có đề mục nào để viết.", 400);

    // Mục nào đã có nội dung đã nhận
    const ids = sections.map((s) => s.id);
    const { data: ents } = await sb.from("shcm_entries").select("section_id, status").in("section_id", ids);
    const filled = new Set((ents ?? []).filter((e) => e.status === "accepted" || e.status === "merged").map((e) => e.section_id));
    const targets = sections.filter((s) => (full ? !filled.has(s.id) : true));
    if (!targets.length) throw new AiError("Các mục đều đã có nội dung. Thầy nói rõ mục nào cần bổ sung.", 409);

    // Thời điểm hiện tại
    const now = nowVN();
    const curWeek = [...(cal ?? [])].reverse().find((c) => c.week_start <= now.date);
    let when = "chưa định ngày họp";
    if (meeting.meeting_date) {
      when = meeting.meeting_date < now.date ? "đã diễn ra" : meeting.meeting_date === now.date ? "diễn ra hôm nay" : "chưa diễn ra (sắp họp)";
    }
    const members = (roster ?? []).filter((m) => m.active !== false);
    const absent = (att ?? []).filter((a) => !a.present).map((a) => {
      const m = members.find((x) => x.id === a.member_id);
      return `${m ? memberName(m) : "?"}${a.reason ? ` (${a.reason})` : ""}`;
    });
    const timeBlock = [
      `Bây giờ là ${now.time}, ${fmtWeekday(now.date)} ngày ${fmtDate(now.date)} (giờ Việt Nam).`,
      curWeek ? `Hôm nay thuộc tuần học thứ ${curWeek.week_no} của năm học.${curWeek.note ? ` Ghi chú lịch tuần này: ${curWeek.note}` : ""}` : "",
      meeting.meeting_date
        ? `Buổi sinh hoạt: ${fmtWeekday(meeting.meeting_date)} ${fmtDate(meeting.meeting_date)}${meeting.meeting_time ? `, ${fmtTime(meeting.meeting_time)}` : ""}${meeting.place ? `, tại ${meeting.place}` : ""}. Buổi họp này ${when}.`
        : "Buổi họp chưa có ngày.",
      meeting.format
        ? `Hình thức họp: ${FORMAT_LABELS[meeting.format]}${meeting.format === "truc_tuyen" ? ` qua ${meeting.online_platform || "nền tảng trực tuyến"}` : ""}.`
        : "",
      (att ?? []).length ? `Điểm danh: có mặt ${members.length - absent.length}/${members.length}${absent.length ? `; vắng: ${absent.join("; ")}` : ""}.` : "Chưa điểm danh.",
    ].filter(Boolean).join("\n");

    const ctx = await buildContext(g, { meetingId, entries: "all", maxChars: 14000 });
    const sources = await loadSourcesText(g, 40000);
    const forms = await loadFormsText(g);

    const sectionList = targets
      .map((s) => {
        const who = s.entry_editors === "leader" ? "tổ trưởng ghi" : "nội dung chung của tổ";
        return `- key "${s.key}": ${partLabel(s.part, meeting.week_from, meeting.week_to) || "(không thuộc phần nào)"} › ${s.title}${s.hint ? ` — mục đích: ${s.hint}` : ""} [${who}${filled.has(s.id) ? "; đã có nội dung, chỉ bổ sung điều còn thiếu" : "; đang trống"}]`;
      })
      .join("\n");

    const request = full
      ? `Viết TẤT CẢ các mục còn trống của biên bản này cho đầy đủ, đúng việc của tổ trong thời điểm này.${instruction?.trim() ? ` ${instruction.trim().slice(0, 2500)}` : ""}`
      : instruction!.trim().slice(0, 15000);
    const past = (history ?? []).slice(-8).map((h) => `${h.role === "ai" ? "Trợ lý" : "Tổ trưởng"}: ${String(h.text).slice(0, 1500)}`).join("\n");

    const out = await askTool<Out>(
      g, "tro_ly_bien_ban",
      withSkill(g, `${SYSTEM_BASE}
${FORMS_RULE}
Bạn là trợ lý biên bản của tổ trưởng. Đọc [Yêu cầu của tổ trưởng] rồi chọn đúng việc:
- Tổ trưởng hỏi (còn thiếu gì, buổi trước kết luận ra sao, ai chưa có ý kiến…): chỉ trả lời ở "tra_loi", để trống "muc".
- Tổ trưởng nhờ soạn: soạn vào "muc", chỉ những mục được nhờ. Nhờ viết cả biên bản hoặc mọi mục còn trống thì trả về TẤT CẢ các mục đang trống, không bỏ mục nào.
- Tổ trưởng đưa ghi chép thô của buổi họp (gõ nhanh hoặc đọc bằng giọng nói nên có thể sai chính tả, thiếu dấu câu): sửa thành câu gọn, xếp từng ý vào đúng mục, không thêm ý. Lời phát biểu của ai thì đưa vào "y_kien" với đúng tên người đó và key của mục liên quan.
- Ngày giờ, địa điểm, thư ký, người vắng, số biểu quyết… mà tổ trưởng nói rõ thì điền vào "thong_tin". Không đoán, không điền điều tổ trưởng không nói.
"tra_loi" là lời nhắn cho tổ trưởng, 1 đến 3 câu ngắn: đã làm gì, còn thiếu gì quan trọng. Khi trả lời câu hỏi thì có thể dài hơn. Bạn không tự sửa được biên bản: mọi thứ là đề xuất chờ tổ trưởng nhận, nên đừng nói là đã lưu hay đã cập nhật.

Cách soạn:
- Tự xác định thời điểm từ [Thời điểm hiện tại]. Buổi họp đã diễn ra thì ghi như việc đã làm. Buổi họp chưa diễn ra thì chỉ soạn phần chuẩn bị: chương trình, nhiệm vụ, văn bản cần triển khai, dự kiến. Tuyệt đối không viết như thể buổi họp đã xảy ra.
- Lấy thông tin từ [Bối cảnh buổi họp] và [Nguồn tư liệu của tổ] (kế hoạch, văn bản, lịch, Drive). [Biểu mẫu của tổ] chỉ để học cách trình bày và giọng văn. Chỉ dùng điều có trong đó, không bịa.
- Chỗ nào thiếu thông tin (số liệu, tên người, ngày, tên văn bản, kết quả…) thì vẫn viết câu, đặt ghi chú đúng dạng [Cần bổ sung: điều cần thêm] ngay chỗ thiếu. Ví dụ: "Lớp 4/3 có [Cần bổ sung: số học sinh] học sinh cần hỗ trợ môn Toán." Mục hoàn toàn không có căn cứ thì viết một dòng: [Cần bổ sung: nội dung tổ trưởng cần ghi cho mục này]. Không dùng chuỗi dấu chấm "......" để chừa trống. Ứng dụng sẽ tô đỏ các ghi chú này để tổ trưởng xem lại.
- Ý kiến của thành viên được ghi riêng ở cuối mỗi mục lớn, không viết vào "muc". Chỉ ghi "y_kien" khi tổ trưởng thuật lại lời người đó. Không bịa lời của ai, không viết "Thầy/Cô … cho rằng …" khi dữ liệu không có.
- Không lặp lại điều đã ghi ở mục khác. Mục đã có nội dung thì chỉ bổ sung điều còn thiếu, không viết lại.

Cách viết:
- Mỗi nội dung một dòng riêng, là một mảng "dong" (ứng dụng sẽ tự thêm gạch đầu dòng, đừng tự gõ "-" hay số thứ tự).
- Câu ngắn, rõ chủ ngữ, giọng một giáo viên viết biên bản cho đồng nghiệp đọc. Đủ ý, không rườm.
- Không văn máy: không mở bài chào hỏi, không câu tổng kết sáo, không "đóng vai trò quan trọng", "không chỉ… mà còn", không liệt kê ba ý cho đẹp, không từ hoa mĩ, không in đậm, không biểu tượng.
- Tên người viết đúng như trong danh sách tổ. Ngày tháng, số liệu chép đúng nguồn.
- Mỗi mục thường 2 đến 6 dòng. Mục V viết phần kết luận: những việc tổ thống nhất, ai làm, hạn hoàn thành.`),
      [{
        type: "text",
        text: `[Thời điểm hiện tại]\n${timeBlock}\n\n[Bối cảnh buổi họp]\n${ctx}\n\n[Nguồn tư liệu của tổ]\n${sources || "(chưa có nguồn nào được bật)"}\n\n[Biểu mẫu của tổ]\n${forms || "(chưa có biểu mẫu nào được bật)"}\n\n[Các mục có thể viết]\n${sectionList}\n\n[Thành viên tổ]\n${members.map((m) => `- ${memberName(m)}`).join("\n")}${past ? `\n\n[Trao đổi trước đó]\n${past}` : ""}\n\n[Yêu cầu của tổ trưởng]\n${request}`,
      }],
      {
        name: "soan_bien_ban",
        description: "Lời nhắn cho tổ trưởng, kèm nội dung đề xuất cho biên bản nếu có",
        input_schema: {
          type: "object",
          properties: {
            tra_loi: { type: "string", description: "Lời nhắn ngắn cho tổ trưởng" },
            muc: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  key: { type: "string", description: "key của mục, đúng như trong danh sách" },
                  dong: { type: "array", items: { type: "string" }, description: "Các dòng nội dung, không kèm gạch đầu dòng. Chỗ thiếu ghi [Cần bổ sung: …]" },
                },
                required: ["key", "dong"],
              },
            },
            y_kien: {
              type: "array",
              description: "Lời phát biểu của thành viên do tổ trưởng thuật lại",
              items: {
                type: "object",
                properties: {
                  thanh_vien: { type: "string", description: "Họ tên đúng như trong [Thành viên tổ]" },
                  key: { type: "string", description: "key của mục liên quan" },
                  noi_dung: { type: "string", description: "Ý kiến, không kèm tên người" },
                },
                required: ["thanh_vien", "key", "noi_dung"],
              },
            },
            thong_tin: {
              type: "object",
              description: "Thông tin buổi họp mà tổ trưởng nói rõ. Không có thì bỏ qua",
              properties: {
                meeting_date: { type: "string", description: "YYYY-MM-DD" },
                meeting_time: { type: "string", description: "Giờ bắt đầu, HH:MM" },
                end_time: { type: "string", description: "Giờ kết thúc, HH:MM" },
                place: { type: "string" },
                topic: { type: "string", description: "Nội dung chính" },
                ncbh_stage: { type: "string", description: "Giai đoạn nghiên cứu bài học" },
                thu_ky: { type: "string", description: "Họ tên thư ký" },
                vang: {
                  type: "array",
                  items: { type: "object", properties: { thanh_vien: { type: "string" }, ly_do: { type: "string" } }, required: ["thanh_vien"] },
                },
                vote_agree: { type: "integer", description: "Số người nhất trí" },
                vote_total: { type: "integer", description: "Tổng số người biểu quyết" },
              },
            },
          },
          required: ["tra_loi"],
        },
      },
      12000,
    );

    const byKey = new Map(targets.map((s) => [s.key, s]));
    // Mục nào AI bỏ sót vẫn có một dòng ghi chú đỏ, để biên bản luôn đủ 5 mục lớn
    const got = new Map<string, string[]>();
    for (const m of out.muc ?? []) {
      if (!byKey.has(m.key)) continue;
      const items = (m.dong ?? []).map((x) => normMark(cleanLine(x))).filter((x) => x && !/^[.…\s]+$/.test(x));
      if (items.length) got.set(m.key, [...(got.get(m.key) ?? []), ...items]);
    }
    if (full) {
      for (const s of targets) if (!got.has(s.key)) got.set(s.key, [`[Cần bổ sung: nội dung mục “${s.title}”]`]);
    }
    let sectionsDone = 0;
    let lines = 0;
    let marks = 0;
    for (const [key, items] of got) {
      const s = byKey.get(key)!;
      marks += items.filter((x) => /\[Cần bổ sung/i.test(x)).length;
      const body = (s.layout === "inline" ? items.join(" ") : items.map((x) => `- ${x}`).join("\n")).slice(0, 8000);
      await sb.from("shcm_entries").delete().eq("section_id", s.id).eq("status", "proposed").eq("source", "ai_summary").eq("author_id", g.profile.id);
      const { error } = await sb.from("shcm_entries").insert({
        section_id: s.id, author_id: g.profile.id, body, source: "ai_summary", status: "proposed", kind: "noi_dung",
      });
      if (!error) { sectionsDone++; lines += items.length; }
    }

    const findMember = (name?: string) => {
      const n = norm(name ?? "");
      if (!n) return null;
      const hit = members.filter((m) => norm(m.full_name) === n);
      const near = hit.length ? hit : members.filter((m) => norm(m.full_name).endsWith(` ${n}`));
      return near.length === 1 ? near[0] : null; // trùng tên thì không đoán
    };

    // Lời phát biểu được thuật lại: vào khung chờ duyệt ở cuối mục lớn
    let opinions = 0;
    const unknown: string[] = [];
    const allKeys = new Map(sections.map((s) => [s.key, s]));
    for (const y of out.y_kien ?? []) {
      const s = allKeys.get(y.key);
      const body = y.noi_dung?.trim();
      if (!s || !body) continue;
      const m = findMember(y.thanh_vien);
      if (!m) unknown.push(y.thanh_vien);
      const { error } = await sb.from("shcm_entries").insert({
        section_id: s.id, author_id: g.profile.id, speaker_id: m?.id ?? null, body: (m ? body : `${y.thanh_vien}: ${body}`).slice(0, 4000),
        source: "ai_assisted", kind: "y_kien", status: "pending",
      });
      if (!error) opinions++;
    }

    // Thông tin buổi họp: chỉ gửi về để tổ trưởng bấm áp dụng
    const t = out.thong_tin ?? {};
    const secretary = findMember(t.thu_ky);
    const away = (t.vang ?? []).flatMap((v) => {
      const m = findMember(v.thanh_vien);
      if (!m) { unknown.push(v.thanh_vien); return []; }
      return [{ member_id: m.id, name: memberName(m), reason: okText(v.ly_do) ?? null }];
    });
    const info = {
      meeting_date: okDate(t.meeting_date), meeting_time: okTime(t.meeting_time), end_time: okTime(t.end_time),
      place: okText(t.place), topic: okText(t.topic), ncbh_stage: okText(t.ncbh_stage),
      secretary: secretary ? { id: secretary.id, name: memberName(secretary) } : undefined,
      absent: away.length ? away : undefined,
      vote_agree: okNum(t.vote_agree), vote_total: okNum(t.vote_total),
    };
    const hasInfo = Object.values(info).some((v) => v !== undefined);

    const reply = [
      out.tra_loi?.trim() || (sectionsDone ? "Đã soạn xong." : "AI chưa tìm được nội dung có căn cứ để viết."),
      unknown.length ? `Chưa nhận ra: ${Array.from(new Set(unknown)).join(", ")}. Thầy kiểm tra lại tên giúp.` : "",
    ].filter(Boolean).join("\n");
    return Response.json({ ok: true, reply, sections: sectionsDone, lines, marks, opinions, info: hasInfo ? info : null });
  } catch (e) {
    return errorResponse(e);
  }
}
