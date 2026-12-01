-- ════════════════════════════════════════════════════════════════════════════
--  GUEST MANAGER — migration 0002 (chạy SAU 0001_init.sql, chạy lại nhiều lần vẫn an toàn)
--
--  Bổ sung cho trang quản lý khách /admin/guests:
--    • cột mới trên `guests`: tên nội bộ, đã mời trực tiếp, đã gửi thiệp online, ghi chú, tin nhắn riêng
--    • bảng `admin_settings`: lưu mẫu tin nhắn mặc định (đồng bộ giữa điện thoại và máy tính)
--    • 3 hàm dành cho admin: tạo / sửa / xoá khách (mỗi hàm là một giao dịch, không để dữ liệu dở dang)
--    • cấp quyền bảng cho vai trò `authenticated` (RLS vẫn chỉ cho người nằm trong `admins`)
--
--  KHÔNG xoá hay thay đổi dữ liệu đang có; token và link thiệp đã phát hành giữ nguyên.
--  Khách ẩn danh (`anon`) KHÔNG nhận thêm quyền nào; 4 hàm của khách (get_invitation, submit_rsvp,
--  list_approved_wishes, submit_wish) không đổi và không trả về các cột mới.
-- ════════════════════════════════════════════════════════════════════════════

-- ───────── Cột mới trên guests ─────────
alter table public.guests add column if not exists internal_name text
  check (internal_name is null or char_length(internal_name) <= 80);
alter table public.guests add column if not exists invited_in_person boolean not null default false;
alter table public.guests add column if not exists online_sent boolean not null default false;
alter table public.guests add column if not exists notes text
  check (notes is null or char_length(notes) <= 500);
-- Mẫu tin nhắn riêng của khách (có thể chứa {{guest_name}} {{guest_display_name}} {{invitation_url}}); null = dùng mẫu mặc định
alter table public.guests add column if not exists invite_message text
  check (invite_message is null or char_length(invite_message) <= 1000);

-- ───────── Cài đặt dành cho admin (mẫu tin nhắn mặc định…) ─────────
create table if not exists public.admin_settings (
  key         text primary key check (key ~ '^[a-z_]{1,40}$'),
  value       text not null check (char_length(value) <= 2000),
  updated_at  timestamptz not null default now()
);
alter table public.admin_settings enable row level security;
revoke all on public.admin_settings from anon;

drop policy if exists admin_all_settings on public.admin_settings;
create policy admin_all_settings on public.admin_settings
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ───────── Quyền bảng cho vai trò `authenticated` ─────────
-- Cần khi dự án tắt "tự động cấp quyền API cho bảng mới". An toàn vì RLS chỉ cho phép admin
-- (policy `admin_all_*` kiểm tra public.is_admin()); người đăng nhập nhưng không phải admin vẫn không đọc/ghi được gì.
grant select, insert, update, delete on public.guests, public.guest_events, public.rsvps, public.admin_settings to authenticated;
grant select on public.admins to authenticated;

-- ───────── Hàm admin 1: tạo khách (kèm các sự kiện được mời) ─────────
-- p_fields: jsonb với các khoá display_name, internal_name, salutation, guest_group, max_attendees,
--           custom_message, hero_message, display_suffix, pronoun, notes, invite_message,
--           invited_in_person, online_sent
-- Chạy với quyền của người gọi (SECURITY INVOKER) nên RLS vẫn áp dụng; ngoài ra kiểm tra is_admin() rõ ràng.
create or replace function public.admin_create_guest(p_id text, p_token text, p_fields jsonb, p_event_ids text[])
returns jsonb
language plpgsql set search_path = public as $$
declare
  v_ev text;
begin
  if not public.is_admin() then
    raise exception 'ERR_FORBIDDEN';
  end if;
  if p_fields is null or jsonb_typeof(p_fields) <> 'object' then
    raise exception 'ERR_INVALID_GUEST';
  end if;

  begin
    insert into public.guests (
      id, token, display_name, internal_name, salutation, guest_group, max_attendees,
      custom_message, hero_message, display_suffix, pronoun, notes, invite_message,
      invited_in_person, online_sent
    ) values (
      p_id, p_token,
      btrim(p_fields->>'display_name'),
      nullif(btrim(p_fields->>'internal_name'), ''),
      nullif(btrim(p_fields->>'salutation'), ''),
      p_fields->>'guest_group',
      (p_fields->>'max_attendees')::int,
      nullif(btrim(p_fields->>'custom_message'), ''),
      nullif(btrim(p_fields->>'hero_message'), ''),
      nullif(btrim(p_fields->>'display_suffix'), ''),
      nullif(btrim(p_fields->>'pronoun'), ''),
      nullif(btrim(p_fields->>'notes'), ''),
      nullif(btrim(p_fields->>'invite_message'), ''),
      coalesce((p_fields->>'invited_in_person')::boolean, false),
      coalesce((p_fields->>'online_sent')::boolean, false)
    );
  exception
    when unique_violation then raise exception 'ERR_DUPLICATE_GUEST';
    when check_violation or not_null_violation or invalid_text_representation or numeric_value_out_of_range
      then raise exception 'ERR_INVALID_GUEST';
  end;

  foreach v_ev in array coalesce(p_event_ids, '{}'::text[]) loop
    insert into public.guest_events (guest_id, event_id) values (p_id, v_ev) on conflict do nothing;
  end loop;

  return jsonb_build_object('id', p_id, 'token', p_token);
end;
$$;

-- ───────── Hàm admin 2: sửa khách (KHÔNG đụng tới id, token, trạng thái mời/gửi) ─────────
create or replace function public.admin_update_guest(p_id text, p_fields jsonb, p_event_ids text[])
returns jsonb
language plpgsql set search_path = public as $$
declare
  v_ev text;
begin
  if not public.is_admin() then
    raise exception 'ERR_FORBIDDEN';
  end if;
  if p_fields is null or jsonb_typeof(p_fields) <> 'object' then
    raise exception 'ERR_INVALID_GUEST';
  end if;

  begin
    update public.guests set
      display_name   = btrim(p_fields->>'display_name'),
      internal_name  = nullif(btrim(p_fields->>'internal_name'), ''),
      salutation     = nullif(btrim(p_fields->>'salutation'), ''),
      guest_group    = p_fields->>'guest_group',
      max_attendees  = (p_fields->>'max_attendees')::int,
      custom_message = nullif(btrim(p_fields->>'custom_message'), ''),
      hero_message   = nullif(btrim(p_fields->>'hero_message'), ''),
      display_suffix = nullif(btrim(p_fields->>'display_suffix'), ''),
      pronoun        = nullif(btrim(p_fields->>'pronoun'), ''),
      notes          = nullif(btrim(p_fields->>'notes'), ''),
      -- chỉ đổi tin nhắn riêng khi p_fields có khoá này (form sửa thông tin khách không gửi khoá này → giữ nguyên)
      invite_message = case when p_fields ? 'invite_message' then nullif(btrim(p_fields->>'invite_message'), '') else invite_message end
    where id = p_id;
  exception
    when check_violation or not_null_violation or invalid_text_representation or numeric_value_out_of_range
      then raise exception 'ERR_INVALID_GUEST';
  end;
  if not found then
    raise exception 'ERR_NOT_FOUND';
  end if;

  delete from public.guest_events where guest_id = p_id;
  foreach v_ev in array coalesce(p_event_ids, '{}'::text[]) loop
    insert into public.guest_events (guest_id, event_id) values (p_id, v_ev) on conflict do nothing;
  end loop;

  return jsonb_build_object('id', p_id);
end;
$$;

-- ───────── Hàm admin 3: xoá khách ─────────
-- Khách đã có RSVP chỉ bị xoá khi p_force = true (xoá khách sẽ xoá luôn RSVP của khách đó).
create or replace function public.admin_delete_guest(p_id text, p_force boolean default false)
returns jsonb
language plpgsql set search_path = public as $$
begin
  if not public.is_admin() then
    raise exception 'ERR_FORBIDDEN';
  end if;
  if not exists (select 1 from public.guests where id = p_id) then
    raise exception 'ERR_NOT_FOUND';
  end if;
  if not coalesce(p_force, false) and exists (select 1 from public.rsvps where guest_id = p_id) then
    raise exception 'ERR_HAS_RSVP';
  end if;
  delete from public.guests where id = p_id;
  return jsonb_build_object('id', p_id, 'deleted', true);
end;
$$;

-- ───────── Quyền thực thi: chỉ người đã đăng nhập (và hàm vẫn tự kiểm tra is_admin) ─────────
revoke all on function public.admin_create_guest(text, text, jsonb, text[]) from public, anon;
revoke all on function public.admin_update_guest(text, jsonb, text[])        from public, anon;
revoke all on function public.admin_delete_guest(text, boolean)             from public, anon;
grant execute on function public.admin_create_guest(text, text, jsonb, text[]) to authenticated;
grant execute on function public.admin_update_guest(text, jsonb, text[])        to authenticated;
grant execute on function public.admin_delete_guest(text, boolean)             to authenticated;

-- Báo cho PostgREST (API của Supabase) nạp lại danh sách bảng/hàm mới
notify pgrst, 'reload schema';
