import { requireLeader } from "@/lib/auth";
import TuLieuTabs from "@/components/TuLieuTabs";
import { createClient } from "@/lib/supabase/server";
import LeaderFiles from "@/components/LeaderFiles";
import type { FileRow } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function Page() {
  const me = await requireLeader();
  const supabase = await createClient();
  const { data } = await supabase.from("shcm_files").select("*").eq("kind", "van_ban_moi").order("created_at", { ascending: false });
  return (
    <div>
      <TuLieuTabs />
      <LeaderFiles kind="van_ban_moi" files={(data ?? []) as FileRow[]} me={me.id} actionLabel="Áp dụng" />
    </div>
  );
}
