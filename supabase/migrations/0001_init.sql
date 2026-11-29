-- ════════════════════════════════════════════════════════════════════════════
--  THIỆP CƯỚI — SCHEMA PRODUCTION CHO SUPABASE
--  Chạy toàn bộ file này trong Supabase Studio → SQL Editor (hoặc `supabase db push`).
--
--  Nguyên tắc bảo mật:
--   1. Mọi bảng bật Row Level Security (RLS) và KHÔNG có policy cho vai trò `anon`
--      → trình duyệt KHÔNG thể SELECT/INSERT/UPDATE trực tiếp bất kỳ bảng nào.
--   2. Khách chỉ làm việc qua 4 hàm SECURITY DEFINER bên dưới. Mỗi hàm tự kiểm tra
--      token ở phía server, validate dữ liệu, và chỉ trả về đúng phần dữ liệu của khách đó.
--   3. Chỉ người nằm trong bảng `admins` (đăng nhập Supabase Auth) mới đọc/sửa toàn bộ.
--   4. KHÔNG bao giờ đặt service_role key vào frontend.
--
--  TRẠNG THÁI: đã chạy thử logic trên PostgreSQL cục bộ (PGlite) nhưng CHƯA chạy trên dự án Supabase thật.
--  Hãy chạy thử theo "Checklist kiểm thử" trong README trước khi gửi thiệp.
-- ════════════════════════════════════════════════════════════════════════════


-- ───────── Bảng dữ liệu ─────────
create table if not exists public.guests (
  id              text primary key check (id ~ '^[A-Za-z0-9_-]{1,64}$'),
  token           text not null unique check (token ~ '^[A-Za-z0-9_-]{10,64}$'),
  display_name    text not null check (char_length(display_name) between 1 and 80),
  salutation      text check (salutation is null or char_length(salutation) <= 40),
  guest_group     text not null check (guest_group in ('groom', 'bride', 'both')),
  max_attendees   int  not null check (max_attendees between 1 and 20),
  custom_message  text check (custom_message is null or char_length(custom_message) <= 300),
  hero_message    text check (hero_message is null or char_length(hero_message) <= 200),
  display_suffix  text check (display_suffix is null or char_length(display_suffix) <= 60),
  pronoun         text check (pronoun is null or char_length(pronoun) <= 30),
  created_at      timestamptz not null default now()
);

-- Nâng cấp cho CSDL đã tạo từ bản cũ (chạy lại an toàn):
alter table public.guests add column if not exists hero_message text check (hero_message is null or char_length(hero_message) <= 200);
alter table public.guests add column if not exists pronoun text check (pronoun is null or char_length(pronoun) <= 30);
alter table public.guests add column if not exists display_suffix text check (display_suffix is null or char_length(display_suffix) <= 60);

create table if not exists public.guest_events (
  guest_id  text not null references public.guests(id) on delete cascade,
  event_id  text not null check (event_id ~ '^[A-Za-z0-9_-]{1,64}$'),
  primary key (guest_id, event_id)
);

create table if not exists public.rsvps (
  guest_id        text primary key references public.guests(id) on delete cascade,
  status          text not null check (status in ('attending', 'declined')),
  attendee_count  int  not null check (attendee_count between 0 and 20),
  note            text check (note is null or char_length(note) <= 300),
  updated_at      timestamptz not null default now(),
  -- declined ⇒ đúng 0 người; còn lại ⇒ ít nhất 1 người
  constraint rsvp_count_matches_status check (
    (status = 'declined' and attendee_count = 0) or (status <> 'declined' and attendee_count >= 1)
  )
);

create table if not exists public.guestbook_entries (
  id          uuid primary key default gen_random_uuid(),
  guest_id    text references public.guests(id) on delete set null,
  name        text not null check (char_length(name) between 1 and 60),
  message     text not null check (char_length(message) between 3 and 500),
  status      text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at  timestamptz not null default now()
);
create index if not exists guestbook_status_created_idx on public.guestbook_entries (status, created_at desc);

-- Danh sách quản trị viên (thêm thủ công — xem README)
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

-- ───────── Row Level Security ─────────
alter table public.guests            enable row level security;
alter table public.guest_events      enable row level security;
alter table public.rsvps             enable row level security;
alter table public.guestbook_entries enable row level security;
alter table public.admins            enable row level security;

-- Thu hồi quyền trực tiếp của khách ẩn danh (lớp bảo vệ thứ hai, ngoài RLS)
revoke all on public.guests, public.guest_events, public.rsvps, public.guestbook_entries, public.admins from anon;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

create policy admin_all_guests   on public.guests            for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy admin_all_events   on public.guest_events      for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy admin_all_rsvps    on public.rsvps             for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy admin_all_wishes   on public.guestbook_entries for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy admin_read_self    on public.admins            for select to authenticated using (user_id = auth.uid());
-- (Cố ý KHÔNG có policy nào cho `anon`.)

-- ───────── Hàm 1: lấy thiệp mời theo token ─────────
create or replace function public.get_invitation(p_token text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  g public.guests;
  r public.rsvps;
begin
  if p_token is null or p_token !~ '^[A-Za-z0-9_-]{8,64}$' then
    return null;
  end if;
  select * into g from public.guests where token = p_token;
  if not found then
    return null;
  end if;
  select * into r from public.rsvps where guest_id = g.id;
  return jsonb_build_object(
    'id', g.id,
    'displayName', g.display_name,
    'salutation', g.salutation,
    'guestGroup', g.guest_group,
    'invitedEventIds', coalesce((select jsonb_agg(event_id order by event_id) from public.guest_events where guest_id = g.id), '[]'::jsonb),
    'maxAttendees', g.max_attendees,
    'customMessage', g.custom_message,
    'heroMessage', g.hero_message,
    'displaySuffix', g.display_suffix,
    'pronoun', g.pronoun,
    'rsvp', case when r.guest_id is null then null else jsonb_build_object(
      'guestId', r.guest_id, 'status', r.status, 'attendeeCount', r.attendee_count,
      'note', r.note, 'updatedAt', r.updated_at) end
  );
end;
$$;

-- ───────── Hàm 2: gửi / cập nhật RSVP ─────────
create or replace function public.submit_rsvp(p_token text, p_status text, p_attendee_count int, p_note text default null)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  g public.guests;
  r public.rsvps;
  v_count int;
  v_note text;
begin
  if p_token is null or p_token !~ '^[A-Za-z0-9_-]{8,64}$' then
    raise exception 'ERR_INVALID_TOKEN';
  end if;
  select * into g from public.guests where token = p_token;
  if not found then
    raise exception 'ERR_INVALID_TOKEN';
  end if;
  if p_status is null or p_status not in ('attending', 'declined') then
    raise exception 'ERR_INVALID_STATUS';
  end if;

  v_note := nullif(btrim(regexp_replace(coalesce(p_note, ''), '[\x01-\x08\x0B\x0C\x0E-\x1F\x7F]', '', 'g')), '');
  if v_note is not null and char_length(v_note) > 300 then
    raise exception 'ERR_NOTE_TOO_LONG';
  end if;

  if p_status = 'declined' then
    v_count := 0;
  else
    v_count := coalesce(p_attendee_count, 0);
    if v_count < 1 or v_count > g.max_attendees then
      raise exception 'ERR_ATTENDEES';
    end if;
  end if;

  -- TUỲ CHỌN: muốn khách chỉ được phản hồi MỘT lần (khớp rsvp.allowUpdate=false trong wedding.ts)?
  -- Bỏ comment 3 dòng dưới. Nếu không, khách được sửa phản hồi bao nhiêu lần tuỳ ý.
  -- if exists (select 1 from public.rsvps where guest_id = g.id) then
  --   raise exception 'ERR_RSVP_LOCKED';
  -- end if;

  insert into public.rsvps as t (guest_id, status, attendee_count, note, updated_at)
  values (g.id, p_status, v_count, v_note, now())
  on conflict (guest_id) do update
    set status = excluded.status, attendee_count = excluded.attendee_count,
        note = excluded.note, updated_at = excluded.updated_at
  returning * into r;

  return jsonb_build_object('guestId', r.guest_id, 'status', r.status,
    'attendeeCount', r.attendee_count, 'note', r.note, 'updatedAt', r.updated_at);
end;
$$;

-- ───────── Hàm 3: danh sách lời chúc ĐÃ DUYỆT (không có thông tin khách) ─────────
create or replace function public.list_approved_wishes(p_limit int default 100)
returns table (id uuid, name text, message text, "createdAt" timestamptz)
language sql stable security definer set search_path = public as $$
  select e.id, e.name, e.message, e.created_at
  from public.guestbook_entries e
  where e.status = 'approved'
  order by e.created_at desc
  limit least(greatest(coalesce(p_limit, 100), 1), 200);
$$;

-- ───────── Hàm 4: gửi lời chúc (luôn ở trạng thái 'pending' chờ duyệt) ─────────
create or replace function public.submit_wish(p_name text, p_message text, p_token text default null)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  g public.guests;
  v_name text;
  v_msg text;
  v_guest_id text;
begin
  v_name := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
  v_msg  := btrim(regexp_replace(coalesce(p_message, ''), '[\x01-\x08\x0B\x0C\x0E-\x1F\x7F]', '', 'g'));
  if char_length(v_name) not between 1 and 60 or char_length(v_msg) not between 3 and 500 then
    raise exception 'ERR_INVALID_WISH';
  end if;

  if p_token is not null and p_token ~ '^[A-Za-z0-9_-]{8,64}$' then
    select * into g from public.guests where token = p_token;
    if found then v_guest_id := g.id; end if;
  end if;

  -- Giới hạn tốc độ CƠ BẢN: 1 lời chúc/20 giây/khách có link, và tối đa 20 lời chúc/phút toàn site.
  -- (Chống spam mạnh hơn cần Cloudflare Turnstile/Vercel Edge — xem README.)
  if v_guest_id is not null and exists (
    select 1 from public.guestbook_entries where guest_id = v_guest_id and created_at > now() - interval '20 seconds'
  ) then
    raise exception 'ERR_RATE_LIMIT';
  end if;
  if (select count(*) from public.guestbook_entries where created_at > now() - interval '1 minute') >= 20 then
    raise exception 'ERR_RATE_LIMIT';
  end if;

  insert into public.guestbook_entries (guest_id, name, message, status)
  values (v_guest_id, v_name, v_msg, 'pending');

  return jsonb_build_object('status', 'pending');
end;
$$;

-- ───────── Quyền thực thi: chỉ 4 hàm này mở cho khách ─────────
revoke all on function public.get_invitation(text)                 from public;
revoke all on function public.submit_rsvp(text, text, int, text)   from public;
revoke all on function public.list_approved_wishes(int)            from public;
revoke all on function public.submit_wish(text, text, text)        from public;
grant execute on function public.get_invitation(text)               to anon, authenticated;
grant execute on function public.submit_rsvp(text, text, int, text) to anon, authenticated;
grant execute on function public.list_approved_wishes(int)          to anon, authenticated;
grant execute on function public.submit_wish(text, text, text)      to anon, authenticated;

-- ───────── Sau khi tạo tài khoản admin trong Supabase Auth ─────────
-- insert into public.admins (user_id) select id from auth.users where email = 'email-cua-ban@example.com';
