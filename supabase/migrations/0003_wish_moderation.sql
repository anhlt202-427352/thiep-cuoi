-- 0003 — Duyệt lời chúc trong trang quản lý (/admin/guests → tab "Lời chúc").
-- Chạy trong Supabase SQL Editor SAU 0001 và 0002. Chạy lại nhiều lần vẫn an toàn, không xoá hay đổi dữ liệu.
--
-- Bảng guestbook_entries đã bật RLS với policy admin_all_wishes (chỉ admin) từ 0001; ở đây chỉ cấp thêm quyền
-- bảng cho vai trò `authenticated` (vì dự án tắt "tự cấp quyền cho bảng mới"). RLS vẫn quyết định ai được dùng:
-- người không nằm trong bảng admins đọc được 0 dòng, và khách ẩn danh (anon) không có quyền gì với bảng này.
-- Admin chỉ được ĐỔI CỘT status (duyệt / từ chối), không sửa được nội dung lời chúc; ngoài ra được xem và xoá.

grant select, delete on public.guestbook_entries to authenticated;
grant update (status) on public.guestbook_entries to authenticated;
revoke all on public.guestbook_entries from anon;

notify pgrst, 'reload schema';
