"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import Logo from "@/components/Logo";
import { TEAM_NAME } from "@/lib/constants";

export default function LoginPage() {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function signIn() {
    setBusy(true);
    setErr("");
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${location.origin}/auth/callback` },
    });
    if (error) {
      setErr("Không đăng nhập được: " + error.message);
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto mt-10 max-w-sm sm:mt-20">
      <div className="card p-6 text-center sm:p-8">
        <div className="flex justify-center"><Logo size={64} /></div>
        <p className="eyebrow mt-4">{TEAM_NAME}</p>
        <h1 className="page-title mt-1">Sổ sinh hoạt chuyên môn</h1>
        <p className="mt-3 text-sm text-gray-600">
          Đăng nhập bằng Gmail. Tài khoản mới chờ tổ trưởng duyệt rồi mới dùng được.
        </p>
        <button onClick={signIn} disabled={busy} className="btn btn-primary btn-lg mt-6 w-full">
          {busy ? "Đang chuyển sang Google…" : "Đăng nhập với Google"}
        </button>
        {err && <p className="mt-3 text-sm text-red-700">{err}</p>}
      </div>
    </div>
  );
}
