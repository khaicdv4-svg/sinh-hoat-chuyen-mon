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
    keys: ["chuong_trinh", "nhiem_vu", "danh_gia_nv", "danh_gia_cm"],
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
    keys: ["ncbh_", "cd_", "chia_se", "chuyen_tiep", "sinh_hoat_cum"],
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

export const BUOC_NCBH = [
  { key: "ncbh_b1", ten: "Bước 1. Xây dựng bài học minh họa" },
  { key: "ncbh_b2", ten: "Bước 2. Dạy minh họa, dự giờ" },
  { key: "ncbh_b3", ten: "Bước 3. Phân tích từ minh chứng" },
  { key: "ncbh_b4", ten: "Bước 4. Vận dụng vào dạy học hằng ngày" },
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
  const ncbh = BUOC_NCBH.map((buoc) => ({ buoc, buoi: meetingsWith((k) => k === buoc.key) }));
  return {
    nhom: NHOM_NOI_DUNG.map((nhom) => ({ nhom, buoi: meetingsWith((k) => nhom.keys.some((p) => matches(k, p))) })),
    ncbh,
    // Mỗi chu trình nghiên cứu bài học khép lại ở Bước 4
    ncbhXong: ncbh[3].buoi.length,
    cum: meetingsWith((k) => k === "sinh_hoat_cum"),
    tongBuoi: meetings.filter((m) => m.kind === "sinh_hoat").length,
  };
}
