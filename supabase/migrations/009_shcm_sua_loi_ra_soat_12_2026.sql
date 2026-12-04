-- Sửa lỗi sau đợt rà soát ngày 04/12/2026. Chỉ đổi hàm và chính sách, không xóa dữ liệu.
-- Chạy một lần trong Supabase › SQL Editor. Chạy lại cũng không sao (dùng create or replace, drop policy if exists).

------------------------------------------------------------------
-- 1. Người chưa được duyệt tự khai hồ sơ: tên vào danh sách tổ ở trạng thái ẩn (active = false).
--    Không còn hiện trong thành phần biên bản, sĩ số, thông báo cho tới khi tổ trưởng duyệt.
------------------------------------------------------------------
create or replace function public.shcm_save_my_profile(p_honorific text, p_full_name text, p_title text)
returns public.shcm_members
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_email text := lower(coalesce(auth.jwt() ->> 'email', ''));
  v_name text := trim(coalesce(p_full_name, ''));
  v_hon text := case when p_honorific = 'Thầy' then 'Thầy' else 'Cô' end;
  v_title text := nullif(trim(coalesce(p_title, '')), '');
  v_row public.shcm_members;
begin
  if v_uid is null then raise exception 'Chưa đăng nhập'; end if;
  if char_length(v_name) < 2 or char_length(v_name) > 120 then raise exception 'Họ và tên cần từ 2 đến 120 ký tự'; end if;

  select * into v_row from public.shcm_members where user_id = v_uid;
  if not found and v_email <> '' then
    select * into v_row from public.shcm_members where email = v_email;
  end if;

  if found then
    update public.shcm_members
       set honorific = v_hon, full_name = v_name, title = v_title, user_id = v_uid,
           email = coalesce(email, nullif(v_email, ''))
     where id = v_row.id
     returning * into v_row;
  else
    -- Dòng mới do chính người dùng tạo: chỉ hiện trong tổ khi tài khoản đã được duyệt
    insert into public.shcm_members (honorific, full_name, title, email, user_id, sort_order, active)
    values (v_hon, v_name, v_title, nullif(v_email, ''), v_uid,
            coalesce((select max(sort_order) from public.shcm_members), 0) + 10,
            public.shcm_is_approved())
    returning * into v_row;
  end if;

  update public.shcm_profiles set full_name = v_name where id = v_uid;
  return v_row;
end $$;

revoke all on function public.shcm_save_my_profile(text, text, text) from public, anon;
grant execute on function public.shcm_save_my_profile(text, text, text) to authenticated;

------------------------------------------------------------------
-- 2. Duyệt tài khoản thì tên hiện trong tổ; từ chối thì ẩn.
--    Chỉ đổi khi trạng thái thật sự đổi, để không bật lại người tổ trưởng đã chủ động ẩn.
------------------------------------------------------------------
create or replace function public.shcm_set_member(p_user uuid, p_role text, p_status text, p_admin boolean)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_old text;
begin
  if not public.shcm_is_admin() then
    raise exception 'Chỉ quản trị mới duyệt tài khoản';
  end if;
  if p_role not in ('giao_vien', 'to_truong', 'quan_li', 'cum') then
    raise exception 'Vai trò không hợp lệ';
  end if;
  if p_status not in ('pending', 'approved', 'rejected') then
    raise exception 'Trạng thái không hợp lệ';
  end if;
  if p_user = auth.uid() and (not p_admin or p_status <> 'approved') then
    raise exception 'Không tự gỡ quyền quản trị của chính mình';
  end if;
  select status into v_old from public.shcm_profiles where id = p_user;
  update public.shcm_profiles
     set role = p_role, status = p_status, is_admin = p_admin
   where id = p_user;
  if v_old is distinct from p_status then
    if p_status = 'approved' then
      update public.shcm_members set active = true where user_id = p_user;
    elsif p_status = 'rejected' then
      update public.shcm_members set active = false where user_id = p_user;
    end if;
  end if;
end $$;

------------------------------------------------------------------
-- 3. Sửa ý kiến, nội dung của mình: không được chuyển sang mục không có quyền ghi.
--    Giữ nguyên các điều kiện cũ (migration 003), thêm kiểm tra quyền của mục mới.
------------------------------------------------------------------
drop policy if exists shcm_entries_update on public.shcm_entries;
create policy shcm_entries_update on public.shcm_entries for update to authenticated
  using (
    public.shcm_is_leader()
    or (author_id = (select auth.uid()) and public.shcm_can_write()
        and ((kind = 'y_kien' and status = 'pending') or (kind = 'noi_dung' and status = 'accepted')))
    or (kind = 'y_kien' and status = 'accepted' and public.shcm_is_section_secretary(section_id))
  )
  with check (
    public.shcm_is_leader()
    or (author_id = (select auth.uid()) and public.shcm_can_write()
        and ((kind = 'y_kien' and status = 'pending'
              and public.shcm_section_opinions(section_id)
              and (speaker_id is null or speaker_id = public.shcm_my_member_id()))
             or (kind = 'noi_dung' and status = 'accepted'
                 and public.shcm_section_allows(section_id, 'entry')
                 and (speaker_id is null
                      or speaker_id = public.shcm_my_member_id()
                      or public.shcm_is_section_secretary(section_id)))))
    or (kind = 'y_kien' and status = 'accepted' and public.shcm_is_section_secretary(section_id))
  );
