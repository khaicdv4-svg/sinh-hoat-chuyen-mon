import { redirect } from "next/navigation";
import { getMyMember, getProfile } from "@/lib/auth";
import ProfileForm from "@/components/ProfileForm";

export const dynamic = "force-dynamic";

export default async function HoSo() {
  const profile = await getProfile();
  if (!profile) redirect("/login");
  const member = await getMyMember(profile.id);
  const first = !member;
  return (
    <div className="mx-auto max-w-xl card p-6">
      <h1 className="mb-4 text-xl font-bold">{first ? "Khai hồ sơ lần đầu" : "Hồ sơ"}</h1>
      <ProfileForm email={profile.email} member={member} first={first} next={profile.status === "approved" ? "/" : "/cho-duyet"} />
    </div>
  );
}
