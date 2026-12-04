/**
 * Đối chiếu biên bản với văn bản chỉ đạo sinh hoạt chuyên môn năm học 2026-2027
 * (Sở GDĐT TP.HCM theo CV 4069/BGDĐT-GDPT ngày 01/7/2026 và Thông tư 15/2026/TT-BGDĐT).
 * Chỉ đọc dữ liệu có sẵn, không ghi gì. Một đề mục có nội dung đã nhận thì tính là buổi đó có làm.
 */

export type NhomNoiDung = { id: number; ten: string; ngan: string; goiY: string; keys: string[] };

/** Năm nhóm nội dung SHCM theo mục II của hướng dẫn. Một đề mục có thể thuộc nhiều nhóm. */
export const NHOM_NOI_DUNG: NhomNoiDung[] = [
  {
    id: 1, ngan: "Chương trình, kế hoạch",
    ten: "Thực hiện chương trình, kế hoạch giáo dục, dạy học tích hợp",
    goiY: "Bàn việc thực hiện chương trình, điều chỉnh kế hoạch dạy học của tổ.",
    keys: ["chuong_trinh", "nhiem_vu", "danh_gia_nv", "danh_gia_cm", "van_ban"],
  },
  {
    id: 2, ngan: "Phương pháp, đánh giá",
    ten: "Đổi mới phương pháp, kiểm tra đánh giá, hỗ trợ học sinh",
    goiY: "Phân tích kết quả học sinh để điều chỉnh dạy học, hỗ trợ học sinh năng khiếu và học sinh còn hạn chế.",
    keys: ["kt_danh_gia", "chuong_trinh"],
  },
  {
    id: 3, ngan: "Nghiên cứu bài học, chuyên đề",
    ten: "Nghiên cứu bài học, chuyên đề, trao đổi kinh nghiệm",
    goiY: "Dạy minh họa, phân tích từ minh chứng hoạt động học của học sinh, không xếp loại giờ dạy.",
    keys: ["ncbh_", "cd_", "chia_se", "chuyen_tiep", "sinh_hoat_cum", "phan_cong_tiep"],
  },
  {
    id: 4, ngan: "Học liệu số",
    ten: "Học liệu số, ngân hàng câu hỏi, nội dung buổi thứ hai",
    goiY: "Xây dựng, chia sẻ học liệu, câu hỏi, công cụ đánh giá dùng chung.",
    keys: ["hoc_lieu_so", "tai_lieu"],
  },
  {
    id: 5, ngan: "Công nghệ số và AI",
    ten: "Ứng dụng công nghệ số và AI có trách nhiệm",
    goiY: "Dùng công nghệ, AI trong soạn bài, học liệu, đánh giá; giữ an toàn thông tin, dữ liệu cá nhân.",
    keys: ["cong_nghe_ai"],
  },
];

/** Chỉ tiêu tối thiểu trong một năm học theo hướng dẫn. */
export const CHI_TIEU = { ncbh: 2, cum: 2 } as const;

/**
 * Bốn bước nghiên cứu bài học. Mẫu của trường chia 2 buổi: buổi Bước 1–2 (ncbh_b1, ncbh_b2)
 * và buổi Bước 3–4 (ncbh_phan_tich, ncbh_y_kien; phần vận dụng ghi ở mục IV van_dung).
 * Mẫu cũ 4 bước dùng ncbh_b3, ncbh_b4.
 */
export const BUOC_NCBH = [
  { key: "ncbh_b1", ten: "Bước 1. Xây dựng bài học minh họa", keys: ["ncbh_b1"] },
  { key: "ncbh_b2", ten: "Bước 2. Dạy minh họa, dự giờ", keys: ["ncbh_b2"] },
  { key: "ncbh_b3", ten: "Bước 3. Phân tích từ minh chứng", keys: ["ncbh_b3", "ncbh_phan_tich", "ncbh_y_kien"] },
  { key: "ncbh_b4", ten: "Bước 4. Vận dụng vào dạy học hằng ngày", keys: ["ncbh_b4"] },
] as const;

const matches = (key: string, pattern: string) => (pattern.endsWith("_") ? key.startsWith(pattern) : key === pattern);

export type MeetingLite = { id: string; title: string; kind: string; status: string; meeting_date: string | null };
export type SectionLite = { id: string; meeting_id: string; key: string };

export type TienDo = {
  nhom: { nhom: NhomNoiDung; buoi: MeetingLite[] }[];
  ncbh: { buoc: (typeof BUOC_NCBH)[number]; buoi: MeetingLite[] }[];
  ncbhXong: number;
  cum: MeetingLite[];
  tongBuoi: number;
};

/** Tính tiến độ từ danh sách buổi họp, đề mục và các đề mục đã có nội dung. Hàm thuần, kiểm thử được. */
export function tinhTienDo(meetings: MeetingLite[], sections: SectionLite[], filledSectionIds: Set<string>): TienDo {
  const byId = new Map(meetings.map((m) => [m.id, m]));
  const filled = sections.filter((s) => filledSectionIds.has(s.id) && byId.has(s.meeting_id));
  const meetingsWith = (test: (key: string) => boolean) => {
    const ids = new Set(filled.filter((s) => test(s.key)).map((s) => s.meeting_id));
    return meetings.filter((m) => ids.has(m.id));
  };
  const b3 = meetingsWith((k) => (BUOC_NCBH[2].keys as readonly string[]).includes(k));
  const b3Ids = new Set(b3.map((m) => m.id));
  const ncbh = BUOC_NCBH.map((buoc, i) => ({
    buoc,
    buoi: i === 2 ? b3
      // Bước 4: mục riêng của mẫu cũ, hoặc mục IV "Vận dụng" của chính buổi phân tích bài học
      : i === 3 ? meetingsWith((k) => k === "ncbh_b4").concat(
          meetingsWith((k) => k === "van_dung").filter((m) => b3Ids.has(m.id))).filter((m, j, a) => a.findIndex((x) => x.id === m.id) === j)
      : meetingsWith((k) => (buoc.keys as readonly string[]).includes(k)),
  }));
  return {
    nhom: NHOM_NOI_DUNG.map((nhom) => ({ nhom, buoi: meetingsWith((k) => nhom.keys.some((p) => matches(k, p))) })),
    ncbh,
    // Một bài nghiên cứu được tính xong khi đã có buổi phân tích và vận dụng (Bước 3–4)
    ncbhXong: new Set([...ncbh[2].buoi, ...ncbh[3].buoi].map((m) => m.id)).size,
    cum: meetingsWith((k) => k === "sinh_hoat_cum"),
    tongBuoi: meetings.filter((m) => m.kind === "sinh_hoat").length,
  };
}

/* ---------------- Bài nghiên cứu (bảng shcm_lessons, migration 010) ---------------- */

/**
 * Đủ các môn học và hoạt động giáo dục bắt buộc ở tiểu học (Chương trình GDPT 2018), theo thứ tự trong chương trình.
 * Tự nhiên và Xã hội học ở lớp 1–3; Khoa học, Lịch sử và Địa lí ở lớp 4–5; Tin học, Công nghệ từ lớp 3. Môn khác vẫn nhập tay được.
 */
export const MON_HOC = [
  "Tiếng Việt", "Toán", "Tiếng Anh", "Đạo đức", "Tự nhiên và Xã hội", "Khoa học", "Lịch sử và Địa lí",
  "Tin học", "Công nghệ", "Giáo dục thể chất", "Âm nhạc", "Mĩ thuật", "Hoạt động trải nghiệm",
] as const;

export type LessonRow = {
  id: string; school_year: string; subject: string; kind: "bai_hoc" | "chuyen_de"; title: string;
  problem: string | null; teacher_member_id: string | null; class_name: string | null; note: string | null; created_at: string;
};

export type LessonView = LessonRow & {
  buoi: MeetingLite[];
  buoc: { ten: string; buoi: MeetingLite[] }[];
  /** Xong khi đã có buổi phân tích, vận dụng (Bước 3–4) */
  xong: boolean;
};

/** Tiến độ từng bài: dùng đúng luật đếm bước như trang Tiến độ, nhưng chỉ trên các buổi gắn với bài. */
export function tinhBai(lesson: LessonRow, linked: MeetingLite[], sections: SectionLite[], filled: Set<string>): LessonView {
  const td = tinhTienDo(linked, sections, filled);
  const buoc = td.ncbh.map((x) => ({ ten: x.buoc.ten, buoi: x.buoi }));
  return { ...lesson, buoi: linked, buoc, xong: buoc[2].buoi.length > 0 || buoc[3].buoi.length > 0 };
}

/** Đếm theo môn: mọi môn trong MON_HOC (kể cả chưa có bài) và các môn khác đã có bài. */
export function demTheoMon(lessons: LessonView[]) {
  const names = [...MON_HOC, ...lessons.map((l) => l.subject).filter((s) => !(MON_HOC as readonly string[]).includes(s))];
  return Array.from(new Set(names)).map((mon) => {
    const ls = lessons.filter((l) => l.subject === mon);
    return { mon, xong: ls.filter((l) => l.xong).length, tong: ls.length };
  });
}
