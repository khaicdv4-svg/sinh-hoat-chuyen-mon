import { createClient } from "@supabase/supabase-js";

/**
 * Client dùng khóa bí mật (sb_secret_…), chỉ chạy trên máy chủ. Không bao giờ gửi xuống trình duyệt.
 * Chưa có SUPABASE_SECRET_KEY thì dùng tạm biến cũ SUPABASE_SERVICE_ROLE_KEY.
 */
export function adminDb() {
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!key || !url) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
