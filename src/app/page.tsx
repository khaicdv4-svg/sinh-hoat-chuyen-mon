import { requireMember, isLeader, getMyMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { todayVN } from "@/lib/format";
import { loadNamHoc } from "@/lib/tien-do-data";
import { demTheoMon } from "@/lib/cong-van";
import type { Meeting } from "@/lib/types";
import HomeView, { type ListFilter } from "@/components/HomeView";

export const dynamic = "force-dynamic";

export default async function Home({ searchParams }: { searchParams: Promise<{ error?: string; xem?: string }> }) {
  const me = await requireMember();
  const sp = await searchParams;
  const supabase = await createClient();
  const leader = isLeader(me);
  const [{ data }, { data: notes }, member] = await Promise.all([
    supabase.from("shcm_meetings").select("*").order("position").order("week_from").order("meeting_date"),
    supabase.from("shcm_notifications").select("id, title, body, created_at").is("read_at", null).order("created_at", { ascending: false }).limit(3),
    getMyMember(me.id),
  ]);
  const meetings = (data ?? []) as Meeting[];

  // Việc chờ tổ trưởng: ý kiến thành viên gửi lên, đề xuất của AI chưa nhận
  let waiting = { opinions: 0, proposals: 0 };
  if (leader) {
    const [op, pr] = await Promise.all([
      supabase.from("shcm_entries").select("id", { count: "exact", head: true }).eq("kind", "y_kien").eq("status", "pending"),
      supabase.from("shcm_entries").select("id", { count: "exact", head: true }).eq("status", "proposed"),
    ]);
    waiting = { opinions: op.count ?? 0, proposals: pr.count ?? 0 };
  }
  const { tienDo, lessons } = await loadNamHoc(supabase, meetings);
  const filter: ListFilter = sp.xem === "mo" || sp.xem === "khoa" ? sp.xem : "tat-ca";
  const greet = member ? `${member.honorific} ${member.full_name.trim().split(/\s+/).pop()}` : me.full_name || "";

  return (
    <HomeView
      meetings={meetings} notes={notes ?? []} leader={leader} today={todayVN()} error={sp.error}
      waiting={waiting} tienDo={tienDo} mon={lessons ? demTheoMon(lessons) : null} filter={filter} greet={greet}
    />
  );
}
