import Link from "next/link";
import { requireMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fmtDate, todayVN } from "@/lib/format";
import { loadNamHoc } from "@/lib/tien-do-data";
import { CHI_TIEU, demTheoMon, type MeetingLite } from "@/lib/cong-van";
import Icon from "@/components/Icon";
import type { Meeting } from "@/lib/types";

export const dynamic = "force-dynamic";

/** Tiến độ cả năm và đối chiếu với văn bản chỉ đạo SHCM 2026-2027. Chỉ đọc, không ghi. */
export default async function Page() {
  await requireMember();
  const supabase = await createClient();
  const { data } = await supabase.from("shcm_meetings").select("*").order("week_from");
  const every = (data ?? []) as Meeting[];
  const all = every.filter((m) => m.kind === "sinh_hoat");
  const today = todayVN();
  const locked = all.filter((m) => m.status === "locked");
  const open = all.filter((m) => m.status === "open");
  const overdue = open.filter((m) => m.meeting_date && m.meeting_date < today);
  const upcoming = open.filter((m) => m.meeting_date && m.meeting_date >= today);
  const noDate = all.filter((m) => !m.meeting_date);
  const online = all.filter((m) => m.format === "truc_tuyen").length;
  const direct = all.filter((m) => m.format === "truc_tiep").length;
  const { tienDo: td, lessons } = await loadNamHoc(supabase, every);
  const mon = lessons ? demTheoMon(lessons) : null;

  const stat = (n: number, label: string, tone = "") => (
    <div className="card p-3 sm:p-4"><div className={`text-2xl font-extrabold sm:text-3xl ${tone || "text-[var(--brand)]"}`}>{n}</div><div className="mt-0.5 text-sm text-gray-600">{label}</div></div>
  );
  const buoiChips = (list: MeetingLite[]) => (
    <div className="mt-2 flex flex-wrap gap-1.5">
      {list.map((m) => <Link key={m.id} href={`/bien-ban/${m.id}`} className="pill badge-open hover:underline">{m.title}</Link>)}
    </div>
  );

  return (
    <div className="grid gap-6">
      <header>
        <p className="eyebrow">Năm học</p>
        <h1 className="page-title mt-1">Tiến độ – Báo cáo</h1>
        <p className="mt-1 max-w-3xl text-sm text-gray-600">
          Số liệu lấy thẳng từ các biên bản. Một mục được tính khi đã có nội dung được nhận vào biên bản.
        </p>
      </header>

      <section>
        <h2 className="card-title mb-3">Tình hình biên bản</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {stat(all.length, "Biên bản cả năm")}
          {stat(locked.length, "Đã khóa (hoàn tất)", "text-[var(--ok)]")}
          {stat(upcoming.length, "Sắp họp")}
          {stat(overdue.length, "Qua ngày, chưa khóa", overdue.length ? "text-[var(--mark)]" : "")}
          {stat(open.length, "Đang mở")}
          {stat(noDate.length, "Chưa định ngày")}
          {stat(direct, "Họp trực tiếp")}
          {stat(online, "Họp trực tuyến")}
        </div>
        {overdue.length > 0 && (
          <div className="card mt-3 border-l-4 !border-l-[var(--mark)] p-4">
            <p className="font-semibold">Cần khóa biên bản</p>
            <ul className="mt-1 grid gap-1 text-sm">
              {overdue.map((m) => <li key={m.id}><Link className="underline" href={`/bien-ban/${m.id}`}>{m.title}</Link> · họp {fmtDate(m.meeting_date)}</li>)}
            </ul>
          </div>
        )}
      </section>

      <section>
        <h2 className="card-title">Bám văn bản chỉ đạo</h2>
        <p className="mb-3 mt-1 text-sm text-gray-600">
          Theo hướng dẫn sinh hoạt chuyên môn năm học 2026-2027 của Sở GDĐT TP.HCM (căn cứ CV 4069/BGDĐT-GDPT, Thông tư 15/2026/TT-BGDĐT).
        </p>

        <div className="grid gap-3 lg:grid-cols-2">
          <div className="card p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold">Nghiên cứu bài học</p>
                <p className="text-sm text-gray-600">Mỗi môn ít nhất {CHI_TIEU.ncbh} bài học nghiên cứu một năm. Không xếp loại giờ dạy.</p>
              </div>
              <Target value={mon ? mon.filter((x) => x.xong >= CHI_TIEU.ncbh).length : td.ncbhXong} target={mon ? mon.length : CHI_TIEU.ncbh} />
            </div>
            {mon && (
              <div className="mt-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold">Theo từng môn (bài đã xong / chỉ tiêu)</p>
                  <Link href="/bai-nghien-cuu" className="text-sm font-semibold text-[var(--brand)] underline">Xem bài nghiên cứu</Link>
                </div>
                <ul className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {mon.map((x) => (
                    <li key={x.mon} className="well flex items-center justify-between gap-2 px-3 py-1.5 text-sm">
                      <span>{x.mon}</span>
                      <b className={x.xong >= CHI_TIEU.ncbh ? "text-[var(--ok)]" : x.tong ? "" : "text-[var(--mark)]"}>{x.xong}/{CHI_TIEU.ncbh}</b>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-sm font-semibold">Các buổi đã làm từng bước (cả tổ)</p>
              </div>
            )}
            <ol className="mt-3 grid gap-2">
              {td.ncbh.map(({ buoc, buoi }) => (
                <li key={buoc.key} className="well px-3 py-2 text-sm">
                  <div className="flex items-center gap-2">
                    <Icon name={buoi.length ? "check" : "clock"} size={17} className={buoi.length ? "text-[var(--ok)]" : "text-gray-400"} />
                    <span className="font-medium">{buoc.ten}</span>
                    <span className="ml-auto text-gray-500">{buoi.length} buổi</span>
                  </div>
                  {buoi.length > 0 && buoiChips(buoi)}
                </li>
              ))}
            </ol>
          </div>

          <div className="grid gap-3">
            <div className="card p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">Sinh hoạt cụm chuyên môn</p>
                  <p className="text-sm text-gray-600">Ít nhất {CHI_TIEU.cum} lần mỗi năm học, nội dung chuẩn bị trước, vận dụng lại ở tổ.</p>
                </div>
                <Target value={td.cum.length} target={CHI_TIEU.cum} />
              </div>
              {td.cum.length > 0 ? buoiChips(td.cum) : <p className="mt-2 text-sm text-[var(--mark)]">Chưa có biên bản nào ghi nội dung sinh hoạt cụm.</p>}
            </div>

            <div className="card p-4">
              <p className="font-semibold">Năm nhóm nội dung sinh hoạt</p>
              <p className="text-sm text-gray-600">Số buổi đã có nội dung cho từng nhóm (mục II của hướng dẫn).</p>
              <ul className="mt-3 grid gap-3">
                {td.nhom.map(({ nhom, buoi }) => (
                  <li key={nhom.id}>
                    <div className="flex items-baseline gap-2 text-sm">
                      <span className="font-semibold">{nhom.id}. {nhom.ten}</span>
                      <span className={`ml-auto shrink-0 font-bold ${buoi.length ? "" : "text-[var(--mark)]"}`}>{buoi.length}/{td.tongBuoi}</span>
                    </div>
                    <div className="meter mt-1"><span style={{ width: `${td.tongBuoi ? (buoi.length / td.tongBuoi) * 100 : 0}%` }} /></div>
                    {buoi.length === 0 && <p className="mt-1 text-xs text-gray-500">Gợi ý: {nhom.goiY}</p>}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

function Target({ value, target }: { value: number; target: number }) {
  const done = value >= target;
  return (
    <div className={`grid h-14 w-14 shrink-0 place-items-center rounded-full border-4 text-center leading-none ${done ? "border-[var(--ok)] text-[var(--ok)]" : "border-[var(--line)]"}`}>
      <span><b className="text-lg">{value}</b><span className="text-xs text-gray-500">/{target}</span></span>
    </div>
  );
}
