import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import MemberRow from "@/components/MemberRow";
import Roster from "@/components/Roster";
import type { Member, Profile } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function Page() {
  await requireAdmin();
  const supabase = await createClient();
  const [{ data }, { data: roster }] = await Promise.all([
    supabase.from("shcm_profiles").select("*").order("created_at"),
    supabase.from("shcm_members").select("*").order("sort_order"),
  ]);
  const all = (data ?? []) as Profile[];
  const pending = all.filter((p) => p.status === "pending");
  const rest = all.filter((p) => p.status !== "pending");
  return (
    <div>
      <h1 className="mb-4 text-xl font-bold">Thành viên</h1>
      <Roster key={(roster ?? []).map((m) => m.id).join(",")} members={(roster ?? []) as Member[]} />

      {pending.length > 0 && <h2 className="mb-2 mt-8 font-semibold">Chờ duyệt ({pending.length})</h2>}
      <div className="grid gap-2">
        {pending.map((p) => <MemberRow key={p.id} p={p} />)}
      </div>
      <h2 className="mb-2 mt-8 font-semibold">Tài khoản</h2>
      <div className="grid gap-2">{rest.map((p) => <MemberRow key={p.id} p={p} />)}</div>
    </div>
  );
}
