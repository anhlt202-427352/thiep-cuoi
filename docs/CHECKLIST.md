# Checklist kiểm tra thủ công trước khi gửi thiệp

## Responsive (mở DevTools → biểu tượng điện thoại, hoặc dùng điện thoại thật)

Thử ở các bề rộng **360, 390, 768, 1024, 1440 px**:

- [ ] Không có thanh cuộn ngang ở bất kỳ phần nào.
- [ ] Chữ tên cô dâu/chú rể không bị cắt hoặc đè lên ảnh.
- [ ] Menu ≡ trên điện thoại mở/đóng được; bấm mục nào cuộn tới đúng phần đó.
- [ ] Các nút bấm đủ lớn để chạm bằng ngón tay (≥ 44 px).
- [ ] Album ảnh: bấm ảnh mở ảnh lớn; có nút đóng ✕; vuốt trái/phải (điện thoại) hoặc phím ← → Esc (máy tính) hoạt động.
- [ ] Nút nhạc 🔈 bật/tắt được (cần bấm một lần vì trình duyệt không tự phát).
- [ ] “Chỉ đường” mở Google Maps đúng địa chỉ; “Xem bản đồ” hiện bản đồ nhúng.
- [ ] Biểu mẫu RSVP và lưu bút dễ nhập trên điện thoại (bàn phím không che nút gửi).

## Nội dung & cá nhân hoá

- [ ] `/` hiện “Quý khách”; `/invite/<token>` hiện đúng tên, nhóm, số người tối đa.
- [ ] Link sai hiện thông báo lịch sự, không lộ tên khách nào.
- [ ] Khách nhà trai chỉ thấy Sân HHB (20/12); khách nhà gái chỉ thấy lịch nhà gái (đón khách 8:00, tiệc 9:30 ngày 19/12) — ảnh bìa, lịch trình, địa điểm, đếm ngược đều đúng nhà; **không** ai thấy sự kiện `draft`.
- [ ] Nút “Chỉ đường” của nhà gái mở đúng vị trí; nút “Thêm vào lịch” đúng giờ và địa điểm.
- [ ] Mọi thông tin ngày giờ, tên, địa chỉ, tên bố mẹ chính xác (đọc kỹ từng dòng!).
- [ ] Không còn chữ “mẫu”, “TODO”, “DEMO” ở những phần công khai (tìm trong `src/config/wedding.ts`).
- [ ] Countdown đúng; sau ngày 20/12/2026 hiện “Ngày vui đã diễn ra”.

## RSVP & lưu bút

- [ ] Gửi RSVP → tải lại trang vẫn thấy trạng thái đã chọn.
- [ ] Chọn “không thể đến” → số người = 0.
- [ ] Không chọn được quá số người tối đa của thiệp.
- [ ] Gửi lời chúc có ký tự đặc biệt `<b>` → hiển thị nguyên văn, không in đậm.
- [ ] (Production) RSVP/lời chúc xuất hiện trong Supabase; lời chúc chỉ hiện sau khi duyệt.

## Chia sẻ & kỹ thuật

- [ ] Dán link vào Zalo/Messenger → hiện đúng tiêu đề + ảnh `og-image.png`.
- [ ] Tải lại (F5) trang `/invite/<token>` trên Vercel không bị 404.
- [ ] `npm run build`, `npm run lint`, `npm test` đều thành công.
- [ ] Không có file `.env.local`, `output/`, danh sách khách thật trong Git.
