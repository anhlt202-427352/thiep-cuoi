# Thiệp cưới online — Tuấn Anh & Quỳnh Trang

Website thiệp cưới một trang (one-page), responsive cho điện thoại và máy tính, có **link riêng cho từng khách mời**, xác nhận tham dự (RSVP) và sổ lưu bút.

Thiệp lưu RSVP và lời chúc trên **Supabase**, nên để nhận phản hồi thật bạn cần làm mục [Chuyển sang production](#6-chuyển-sang-production-nhận-rsvp-thật) trước khi gửi thiệp.

---

## 1. Chạy thử trên máy (Windows + VS Code)

**Cần có:** [Node.js](https://nodejs.org) bản **22 LTS** (tối thiểu 22.12; Node 20.19 chạy được web nhưng không chạy được test). Kiểm tra bằng `node -v` trong Terminal.

1. Mở thư mục dự án bằng VS Code (File → Open Folder).
2. Mở Terminal (Ctrl + `) rồi chạy:

```bash
npm install
npm run dev
```

3. Mở địa chỉ hiện ra (thường là <http://localhost:5173>). Sửa file nào, trang tự cập nhật.

> Khi chưa tạo file `.env.local` (khai báo Supabase), trang thiệp vẫn hiện bình thường nhưng link khách `/invite/...`, RSVP và lưu bút sẽ báo “chưa cấu hình”. Xem mục 6.

Muốn mở bằng điện thoại cùng mạng Wi‑Fi: dùng địa chỉ `Network` mà terminal in ra (ví dụ `http://192.168.1.x:5173`).

### Các lệnh khác

| Lệnh | Tác dụng |
|---|---|
| `npm run dev` | Chạy thử khi đang chỉnh sửa |
| `npm run build` | Kiểm tra kiểu dữ liệu + đóng gói bản chạy thật vào thư mục `dist/` |
| `npm run preview` | Xem thử bản `dist/` sau khi build |
| `npm run lint` | Kiểm tra lỗi code |
| `npm run typecheck` | Kiểm tra kiểu TypeScript |
| `npm test` | Chạy bộ kiểm thử tự động |
| `npm run guests:import -- <file.csv> --base-url <địa chỉ web>` | Sinh token + link mời từ danh sách khách (xem mục 5) |

---

## 2. Link khách mời

Mỗi khách có một link riêng dạng `/invite/<token>` (sinh bằng `npm run guests:import`, xem mục 5). **Mỗi khách chỉ được mời đến một nhà.** Khách nhà gái chỉ thấy tiệc nhà gái và địa chỉ nhà gái (ảnh bìa, lịch trình, địa điểm, bản đồ, đếm ngược, file lịch đều theo lịch của khách đó; tên cô dâu và nhà gái hiện trước). Khách nhà trai thấy lễ ở Sân HHB. Trang chung `/` (không có link riêng) hiển thị lịch cả hai nhà kèm nhắc khách mở link mời cá nhân. Dòng ngày ở ảnh bìa và chân trang cũng theo lịch của khách: nhà trai “Chủ Nhật · 20/12/2026”, nhà gái “Thứ Bảy · 19/12/2026”, trang chung “19 – 20/12/2026”. Mô tả và ảnh xem trước khi chia sẻ link chỉ ghi chung “tháng 12/2026” vì mọi link dùng chung một bản xem trước.

Những điều nên thử sau khi kết nối Supabase:

- **Link sai:** `/invite/abc-khong-ton-tai` → thông báo lịch sự, không lộ danh sách khách.
- **Trang chung `/`:** hiện “Quý khách”; phần RSVP yêu cầu link riêng.
- **RSVP:** mở link riêng → chọn tham dự → gửi → tải lại trang vẫn còn. Chọn “không thể đến” thì số người luôn là 0.
- **Lưu bút:** gửi lời chúc; lời chúc chờ bạn duyệt trước khi hiện công khai. Gửi liên tiếp quá nhanh sẽ bị chặn.

---

## 3. Đổi nội dung thành của bạn

> **Chỉ cần sửa `src/config/wedding.ts` và thay ảnh trong `public/images`.** Không cần đụng vào code giao diện.

Mở `src/config/wedding.ts` (có chú thích tiếng Việt từng mục). Sửa chữ trong dấu nháy, giữ nguyên dấu phẩy ở cuối dòng.

| Muốn đổi | Sửa ở mục |
|---|---|
| Tên cô dâu/chú rể, bố mẹ hai bên | `couple` |
| Ngày cưới (mốc hiển thị ở ảnh bìa) | `wedding` |
| Địa điểm nhà trai, nhà gái: tên, địa chỉ, toạ độ, ghi chú | `venues` |
| Danh sách sự kiện (ăn hỏi, đón dâu, tiệc nhà gái…) và địa điểm của từng sự kiện | `events` (cột `venueId`) |
| Ảnh bìa, album ảnh | `heroImage`, `gallery` |
| Câu chuyện của hai bạn | `story` |
| Link video | `video.url` |
| Nhạc nền | `music.src` |
| Ẩn/hiện từng phần của trang | `sectionVisibility` (đổi `true` ↔ `false`) |
| Tắt nút nhạc, chia sẻ, thêm lịch… | `featureFlags` |
| Mọi dòng chữ trên giao diện (nút, tiêu đề, thông báo) | `texts` |
| Tiêu đề và ảnh khi chia sẻ qua Zalo/Facebook | `site` |
| Màu sắc, font | `src/config/theme.ts` |

Khi chạy `npm run dev`, nếu bạn nhập sai định dạng ngày/giờ, cửa sổ Console của trình duyệt (F12) sẽ báo lỗi dễ hiểu.

### Lịch trình & sự kiện nháp

Mỗi sự kiện trong `events` có `status`:

- `'confirmed'` — hiển thị cho khách.
- `'draft'` — **ẩn hoàn toàn** với khách (an toàn cho thông tin chưa chốt).

Hiện đã xác nhận: đón khách 10:00 và lễ 10:30 ngày 20/12/2026 tại Sân chung cư HHB (nhà trai), và đón khách 8:00 và tiệc 9:30 ngày 19/12/2026 của nhà gái tại Xóm Ngõ Giữa, xã Dân Hòa. Lễ ăn hỏi (18/12/2026) và lễ đón dâu vẫn là `draft` vì giờ/địa điểm chưa xác nhận, có dòng `TODO` để bạn điền. Khi đã chốt: điền `time`, `venueId`, rồi đổi sang `status: 'confirmed'`. Muốn thêm sự kiện: sao chép một khối `{ ... }`, đổi `id` (không trùng), chọn `venueId` trong danh sách `venues`, rồi thêm `id` đó vào cột `invited_event_ids` của khách cần mời. Muốn thêm địa điểm mới: sao chép một khối trong `venues`.

**Cách mời mỗi khách về đúng một nhà:** trong CSV, khách nhà trai ghi `invited_event_ids` = `welcome-guests|ceremony`; khách nhà gái ghi `bride-welcome|bride-party`. Cột `guest_group` chỉ là nhãn nhóm (và quyết định thứ tự tên/gia đình hiện trước); **sự kiện được mời mới quyết định địa điểm khách nhìn thấy**.

`audience` quyết định nhóm nào thấy sự kiện: `'groom'` (khách nhà trai + khách “cả hai”), `'bride'` (nhà gái + “cả hai”), `'both'` (mọi người). Khách còn phải được mời đích danh sự kiện đó (`invited_event_ids`).

### Thay ảnh

1. Chép ảnh `.jpg`/`.webp` vào `public/images` (nên nén dưới ~400 KB/ảnh; ảnh bìa nên đứng, tỉ lệ 4:5, ví dụ 1200×1500).
2. Trong `wedding.ts`, sửa `src: '/images/ten-anh-cua-ban.jpg'` và `width`, `height` đúng kích thước thật (để trang không bị giật khi ảnh tải).
3. Thêm/bớt ảnh album bằng cách thêm/xoá dòng trong `gallery`. Ảnh gốc nặng để ở `public/images`, ảnh đã nén cho web để ở `public/images/web`.

### Thêm nhạc

Chép file `.mp3` bạn có quyền dùng vào `public/music`, rồi đặt `music: { src: '/music/ten-file.mp3', title: '...' }`. Nếu để trống `src`, nút nhạc sẽ ẩn. Trình duyệt **không cho tự phát nhạc** trước khi khách chạm vào trang, nên nhạc bật ở lần bấm đầu tiên (nút “Mở thiệp”) và khách có thể tắt bằng nút loa.

### Video, bản đồ

- Phần **Video** tự ẩn khi `video.url` để trống. Dán link YouTube/Vimeo/`.mp4` (bắt buộc `https`) để hiện; video không tự phát.
- **Bản đồ / Chỉ đường:** mỗi địa điểm trong `venues` có nút “Chỉ đường” riêng. Nếu địa điểm có `coordinates` (độ thập phân, ví dụ `{ lat: 20.808722, lng: 105.758222 }`) thì dùng toạ độ, nếu không dùng tên + địa chỉ. Toạ độ nhà gái là toạ độ bạn cung cấp (20°48'31.4"N 105°45'29.6"E); Sân HHB chưa có toạ độ nên dùng tên + địa chỉ. Bản đồ nhúng chỉ tải khi khách bấm “Xem bản đồ”.
- Dự án **không có phần mừng cưới/QR** — đã được bỏ theo yêu cầu.

---

## 4. Cấu trúc thư mục

```text
src/
  config/
    wedding.ts        ← FILE BẠN SỬA: nội dung, ngày giờ, sự kiện, chữ, bật/tắt section
    theme.ts          ← màu sắc, font
  components/         ← các phần của trang (Hero, Timeline, Gallery, Rsvp, Guestbook…)
  pages/              ← HomePage (/), InvitePage (/invite/:token), AdminGuestsPage (/admin/guests)
  services/           ← tách "nơi lưu dữ liệu" khỏi giao diện
    supabaseAdapter.ts  Supabase (production)
    backend.ts          chọn Supabase (hoặc báo chưa cấu hình)
    invitationService.ts, rsvpService.ts, guestbookService.ts
  lib/                ← hàm tiện ích: ngày giờ, lọc sự kiện, kiểm tra dữ liệu, CSV, .ics, token…
  types.ts            ← kiểu dữ liệu (Guest, RSVP, WeddingEvent…)
public/
  images/             ← ảnh (thay ảnh cưới thật tại đây)
  music/              ← nhạc nền
  og-image.png        ← ảnh hiện khi chia sẻ link (1200×630) — nên thay
  favicon.svg
supabase/migrations/0001_init.sql   ← bảng + bảo mật cho production
scripts/generate-guests.ts          ← CSV → token + link mời + SQL
samples/guests-sample.csv           ← CSV mẫu
.env.example   vercel.json
```

Một giao diện duy nhất (`InvitationView`) phục vụ cả trang chung `/` lẫn thiệp cá nhân `/invite/:token`.

---

## 5. Quản lý danh sách khách mời (CSV → link riêng)

**Quy trình:** Google Sheets → xuất CSV → chạy script → gửi link cho từng khách.

1. Soạn danh sách trong Google Sheets với đúng các cột (xem `samples/guests-sample.csv`):

   `guest_id, display_name, salutation, guest_group, invited_event_ids, max_attendees, custom_message, hero_message, display_suffix, pronoun`

   - `guest_id`: mã ngắn không trùng, chỉ chữ không dấu/số/`-`/`_` (ví dụ `khach-001`).
   - `display_name`: tên hiển thị trên thiệp, có dấu thoải mái (ví dụ `Vợ chồng Phương – An`).
   - `salutation`: cách xưng hô, để trống = “Trân trọng kính mời”.
   - `guest_group`: `groom`, `bride` hoặc `both`.
   - `invited_event_ids`: id sự kiện, ngăn cách bằng dấu `|` (ví dụ `welcome-guests|ceremony`).
   - `max_attendees`: để trống = mặc định 10 người (đổi ở `rsvp.defaultMaxAttendees` trong `wedding.ts`); hoặc số từ 1 đến 20. Số này không hiển thị cho khách, chỉ dùng để kiểm tra khi khách gửi RSVP.
   - `custom_message`: lời nhắn riêng (tuỳ chọn).
   - `display_suffix`: cụm phụ hiện nhỏ, nghiêng ngay dưới tên trên thẻ lời mời (tuỳ chọn, ≤ 60 ký tự), ví dụ `và người thương`, `cùng gia đình`. Nhờ vậy tên chính vẫn to rõ trên một dòng. Để trống = chỉ hiện tên.
   - `pronoun`: cách xưng hô thay cho chữ "bạn" trong các câu mời ở ảnh bìa và thẻ lời mời (tuỳ chọn, ≤ 30 ký tự), ví dụ `anh`, `chị`, `cô chú`, `hai bạn`. Để trống = "bạn" (đổi mặc định ở `texts.invitation.defaultPronoun`). Kết hợp với `salutation` (đứng trên tên, ví dụ "Kính mời", "Thân mời"). Trong câu mẫu dùng `{pronoun}`.
   - `hero_message`: câu mời riêng ở ảnh bìa (tuỳ chọn, ≤ 200 ký tự), dùng được `{name}`, `{salutation}`, `{pronoun}`, `{display_suffix}`, `{groom}`, `{bride}`. Ví dụ `{salutation} {pronoun} {display_suffix} đến chung vui cùng Trang và Tuấn Anh nhé!` → “Thân mời em và người thương đến chung vui cùng Trang và Tuấn Anh nhé!”; khách không có `display_suffix` thì phần đó tự biến mất. Để trống = câu mặc định theo nhà trai/nhà gái.
2. **File → Tải xuống → CSV (.csv)**. Hệ thống xử lý đúng UTF‑8, dấu phẩy trong ô có ngoặc kép, ký tự `–`, `/`, `&`.
3. Chạy:

   ```bash
   npm run guests:import -- danh-sach-khach.csv --base-url https://ten-cua-ban.vercel.app
   ```

4. Kết quả trong thư mục `output/` (đã được `.gitignore`, **không đưa lên Git**):
   - `guests-with-links.csv` — danh sách kèm cột `token` và `invitation_url`; mở bằng Excel/Google Sheets để gửi link từng người. Hai cột `rsvp_status`, `attendee_count` để trống cho bạn tự đối chiếu.
   - `guests-import.sql` — dán vào Supabase SQL Editor để nạp khách (xem mục 6).

Script **báo lỗi kèm số dòng** nếu trùng `guest_id`, sai nhóm, số người không hợp lệ hoặc id sự kiện không tồn tại; chạy lại script sẽ **giữ nguyên token** của khách cũ và chỉ cấp token mới cho khách mới. Token sinh bằng bộ sinh số ngẫu nhiên an toàn (`crypto`), 12 ký tự, không liên quan đến tên khách.

> **Lưu ý riêng tư:** Ai có link thì xem được thiệp và gửi RSVP theo quyền của link đó. Link không phải là đăng nhập hay xác minh danh tính. Đừng đưa danh sách khách thật vào bất kỳ file nào nằm trong mã nguồn công khai.

---

## 6. Chuyển sang production (nhận RSVP thật)

### Cách lưu dữ liệu

| | **Supabase (bản chạy thật)** |
|---|---|
| Nơi lưu RSVP/lời chúc | Cơ sở dữ liệu PostgreSQL của bạn |
| Chủ thiệp xem ở đâu | Supabase Studio |
| Danh sách khách | Bảng `guests` trong DB, nhập bằng CSV |
| Lời chúc | Chờ bạn duyệt (`pending` → `approved`) |
| Kiểm tra token, số người, độ dài | **Ở server** (hàm SQL), không thể qua mặt từ frontend |

Ứng dụng chỉ dùng Supabase: cần khai báo **cả hai** biến `VITE_SUPABASE_URL` và `VITE_SUPABASE_ANON_KEY` (trong `.env.local` khi chạy máy, và trong phần Environment Variables của nơi deploy). Thiếu một trong hai, RSVP/lưu bút báo lỗi “chưa cấu hình” chứ không lưu giả.

### Trạng thái triển khai — đọc kỹ

- ✅ **Đã viết:** migration SQL (`supabase/migrations/0001_init.sql`), adapter `supabaseAdapter.ts`, script nhập khách.
- 🧪 **Đã kiểm thử một phần, nhưng CHƯA kiểm thử với một dự án Supabase thật.** Khi phát triển: (1) file SQL được chạy thử trên một engine PostgreSQL cục bộ (PGlite, có giả lập vai trò `anon`/`authenticated`) — đã xác nhận khách ẩn danh không đọc/ghi trực tiếp bảng được, token sai bị từ chối, vượt số người bị từ chối, `declined` luôn = 0 người, lời chúc `pending` không công khai, giới hạn tốc độ hoạt động; (2) phía giao diện được thử với máy chủ giả lập trả về đúng định dạng JSON. Các phần **chưa** được thử: lớp PostgREST của Supabase, chính sách quản trị dùng `auth.uid()` thật, và email/đăng nhập. Hãy chạy checklist bên dưới trên dự án thật trước khi gửi thiệp.
- ❌ **Chưa có:** duyệt lời chúc trong trang quản trị, tự động chống spam nâng cao (CAPTCHA), metadata chia sẻ riêng từng khách.

### Các bước

1. Tạo dự án tại [supabase.com](https://supabase.com) (gói miễn phí đủ dùng).
2. Mở **SQL Editor**, dán toàn bộ `supabase/migrations/0001_init.sql` và chạy.
3. Tạo tài khoản quản trị: **Authentication → Users → Add user**, rồi chạy trong SQL Editor (đổi email):

   ```sql
   insert into public.admins (user_id) select id from auth.users where email = 'email-cua-ban@example.com';
   ```
4. Nhập khách: chạy `npm run guests:import` (mục 5), mở `output/guests-import.sql`, dán vào SQL Editor và chạy.
5. Lấy **Project URL** và **anon public key** ở *Project Settings → API*. Tạo file `.env.local` (sao chép từ `.env.example`):

   ```env
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJ...
   VITE_SITE_URL=https://ten-cua-ban.vercel.app
   ```

   🔒 **Chỉ dùng anon key.** Tuyệt đối không dùng `service_role` key trong bất kỳ biến `VITE_*` nào; mọi biến này bị đóng gói vào mã mà ai cũng đọc được. Không commit `.env.local` (đã nằm trong `.gitignore`).
6. Xem RSVP: **Table Editor → `rsvps`**. Duyệt lời chúc: **Table Editor → `guestbook_entries`**, đổi `status` từ `pending` sang `approved` (hoặc `rejected`).

### Mô hình bảo mật

- Mọi bảng bật RLS và **không có policy nào cho khách ẩn danh** → trình duyệt không thể đọc hay ghi trực tiếp, không thể tải toàn bộ bảng `guests`.
- Khách chỉ dùng 4 hàm SQL (`get_invitation`, `submit_rsvp`, `list_approved_wishes`, `submit_wish`); mỗi hàm tự kiểm tra token, giới hạn số người ≤ `max_attendees`, `declined` ⇒ 0 người, giới hạn độ dài, và chỉ trả về dữ liệu của chính khách đó (lời chúc công khai không kèm thông tin khách).
- Lời chúc luôn vào trạng thái `pending`; chỉ lời chúc `approved` mới hiển thị. Nội dung luôn được hiển thị dạng văn bản thuần (React tự escape), không chèn HTML được.
- Chống spam **cơ bản**: 1 lời chúc/20 giây/khách có link và tối đa 20 lời chúc/phút toàn site. Nếu lo bị spam nặng, hãy thêm Cloudflare Turnstile hoặc rate-limit ở lớp Vercel.
- Token ngẫu nhiên 72 bit; không tăng dần, không dựa trên tên.

### Checklist kiểm thử Supabase (làm trước khi gửi thiệp)

- [ ] Mở `/invite/<token thật>` → đúng tên khách, lịch mời, số người tối đa.
- [ ] Mở `/invite/token-sai` → báo “Không tìm thấy thiệp mời này”.
- [ ] Gửi RSVP → dòng xuất hiện trong bảng `rsvps`; tải lại trang vẫn còn trạng thái.
- [ ] Thử gửi số người lớn hơn `max_attendees` (ví dụ bằng DevTools) → bị từ chối.
- [ ] Gửi lời chúc → vào `guestbook_entries` ở `pending` và **chưa** hiện trên trang; đổi sang `approved` → hiện.
- [ ] Trong DevTools, thử `fetch('<URL>/rest/v1/guests?select=*', {headers:{apikey:'<anon>'}})` → phải **không** trả về dữ liệu khách (mảng rỗng hoặc lỗi quyền).
- [ ] Không thấy `service_role`, tên khách thật hay token trong mã nguồn đã build (`dist/`).

### Tính năng cần làm thêm sau (backlog)

- Duyệt lời chúc và xuất CSV RSVP trong trang quản trị.
- Chống spam bằng CAPTCHA.
- Ảnh xem trước (Open Graph) riêng từng khách — xem “Giới hạn chia sẻ” bên dưới.

---

## 7. Deploy lên Vercel

1. Đưa mã lên GitHub (repo **riêng tư** nếu có thể). Không commit `.env.local` và thư mục `output/`.
2. Vào [vercel.com](https://vercel.com) → **Add New → Project** → chọn repo. Vercel tự nhận Vite (build: `npm run build`, thư mục ra: `dist`).
3. Thêm biến môi trường (*Settings → Environment Variables*): `VITE_SITE_URL`, và nếu dùng Supabase thì `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`. Bấm **Deploy**.
4. Mở thử `https://<tên-miền>/invite/<token>` rồi **tải lại trang (F5)** — phải vẫn hiện thiệp, không báo 404. File `vercel.json` đã cấu hình chuyển mọi đường dẫn về `index.html`, đồng thời gắn `X-Robots-Tag: noindex` cho `/invite/*`.
5. Sau khi có tên miền chính thức: điền `site.url` trong `wedding.ts` (hoặc `VITE_SITE_URL`), đổi `public/og-image.png` bằng ảnh 1200×630 của bạn, rồi deploy lại. Kiểm tra bản xem trước bằng công cụ như Facebook Sharing Debugger.

> Chưa deploy gì cả trong lần tạo dự án này — bạn tự thực hiện các bước trên.

### Giới hạn chia sẻ (Zalo/Facebook/Messenger)

Đây là ứng dụng một trang (SPA): mọi link, kể cả `/invite/<token>`, dùng **cùng một** ảnh/tiêu đề xem trước (đọc từ `index.html`). Điều này có lợi cho riêng tư — tên khách không bị lộ trong bản xem trước. Muốn xem trước **riêng từng khách** (ví dụ “Thiệp mời Anh Minh”) cần render phía server (Vercel Edge Function hoặc Next.js) tra token rồi trả HTML có thẻ `og:*` riêng; việc này chưa được làm, và cũng sẽ đưa tên khách ra các nền tảng mạng xã hội, nên hãy cân nhắc.

---

## 8. Kiểm thử

- `npm test` — 47 kiểm thử tự động: tra token, mỗi khách chỉ thấy một nhà, lọc sự kiện theo nhóm/nháp, toạ độ nhà gái, đếm ngược theo lịch từng khách, kiểm tra RSVP (declined = 0, vượt số người), kiểm tra lời chúc, countdown không âm, múi giờ, CSV/UTF‑8, `.ics`, cấu hình mặc định, mẫu câu mời theo xưng hô.
- Kiểm thử trình duyệt thật (Playwright) đã được chạy thủ công khi phát triển ở bề rộng 360, 390, 768, 1024, 1440 px: không có cuộn ngang, không lỗi console; luồng link riêng, RSVP sau khi tải lại, XSS lời chúc, lightbox (phím ← → Esc), menu di động. Thao tác vuốt ảnh trên màn hình cảm ứng đã được cài đặt nhưng chưa thử trên điện thoại thật.
- Checklist kiểm tra thủ công trước khi gửi: [`docs/CHECKLIST.md`](docs/CHECKLIST.md).

---

## 9. Các việc bạn cần làm / điền (TODO)

- [ ] Thay **ảnh cưới thật**, ảnh Open Graph `public/og-image.png`.
- [ ] Chốt và điền giờ/địa điểm cho **lễ ăn hỏi (18/12/2026) và lễ đón dâu**, rồi đổi sang `confirmed`. (Đón khách 8:00 và tiệc 9:30 ngày 19/12 của nhà gái đã xác nhận; có thể điền thêm `note` cho từng địa điểm, ví dụ chỉ dẫn gửi xe.)
- [ ] Kiểm tra lại tên địa điểm nhà gái (đang ghi “Nhà gái”) và địa chỉ cho phù hợp.
- [ ] (Tuỳ chọn) link video, file nhạc, ghi chú gửi xe (`venueNote`).
- [ ] Chuẩn bị danh sách khách thật (CSV) và chuyển sang Supabase trước khi gửi thiệp.
- [ ] Điền `site.url` sau khi có tên miền.

## 10. Ghi chú kỹ thuật

- **Công nghệ:** Vite + React + TypeScript + Tailwind CSS + React Router + lucide-react. Font Cormorant Garamond và Be Vietnam Pro được đóng gói sẵn (`@fontsource`, đủ dấu tiếng Việt, không phụ thuộc Google Fonts).
- **Không dùng thư viện animation (Framer Motion):** hiệu ứng hiện dần dùng CSS + `IntersectionObserver` nhẹ hơn, đủ cho nhu cầu và dễ bảo trì; tự tắt khi người dùng bật “giảm chuyển động”.
- **Múi giờ:** mọi mốc thời gian dùng `+07:00` (Việt Nam không có giờ mùa hè) nên countdown và file lịch đúng bất kể múi giờ của người xem.
- **Thêm vào lịch:** nút Google Calendar cho sự kiện chính và tải file `.ics` cho toàn bộ sự kiện khách được thấy. Thời lượng mặc định 120 phút (`calendarDurationMinutes`) vì chưa có giờ kết thúc chính thức.

## Hiệu ứng & tuỳ chỉnh nhanh

Trong `src/config/wedding.ts`:

- `featureFlags.fallingPetals`: `true`/`false` — cánh hồng rơi trên thiệp (tự tắt khi máy bật "giảm chuyển động").
- `featureFlags.envelope`: `true`/`false` — phong bì mở đầu, chỉ hiện một lần mỗi phiên.
- `couple.heartStyle`: kiểu trái tim thay cho dấu "&" — `solid`, `outline`, `double` hoặc `ornate`.
- `rsvp.defaultMaxAttendees`: số khách tối đa mặc định (10), không hiển thị.
- `texts.hero.invitationByHouse`: câu mời theo nhà trai/nhà gái.


## Quản lý khách mời (`/admin/guests`)

Trang riêng cho chủ thiệp: thêm/sửa/xoá khách, copy tin mời kèm link cá nhân, đánh dấu "đã mời trực tiếp" / "đã gửi thiệp online", xem RSVP.

**Cài đặt (làm một lần):**

1. Supabase → SQL Editor → chạy toàn bộ `supabase/migrations/0002_guest_manager.sql` (chạy sau `0001_init.sql`, chạy lại nhiều lần vẫn an toàn, không xoá dữ liệu).
2. Supabase → Authentication → Sign In / Providers → tắt **Allow new users to sign up** (chỉ tài khoản bạn tạo tay mới đăng nhập được).
3. Tài khoản đăng nhập phải có trong bảng `admins` (xem mục tạo admin phía trên).
4. Vercel → Settings → Environment Variables: thêm `VITE_SITE_URL=https://thiep-cuoi-7mgh.vercel.app` (để link cá nhân không bị thành localhost), rồi Redeploy.
5. `git add . && git commit -m "Guest Manager" && git push` để Vercel deploy, rồi mở `/admin/guests`.

**Lưu ý:**
- Bảo mật nằm ở Supabase (RLS + hàm `admin_*`); frontend chỉ dùng anon key, không có service_role.
- Khách thêm trong trang quản trị có hiệu lực ngay, không cần deploy lại.
- Script `guests:import` ghi cùng bảng `guests`; sau khi dùng trang quản trị, đừng import lại CSV cũ để khỏi ghi đè chỉnh sửa.
- Link cá nhân (token) không bao giờ đổi khi sửa khách.

**Nhập khách hàng loạt từ CSV:** ở trang `/admin/guests` bấm nút biểu tượng tải lên cạnh ô tìm kiếm → chọn file CSV (cùng cột với file `guests.csv` cũ; Excel tiếng Việt lưu bằng dấu `;` cũng đọc được) → xem trước từng dòng → bỏ chọn dòng không muốn → bấm "Nhập". Chỉ thêm mới: `guest_id` đã có thì bỏ qua, tên trùng thì mặc định không chọn. Để trống `guest_id` / `invited_event_ids` thì hệ thống tự sinh mã và dùng sự kiện mặc định của nhà đó. Có nút "Tải file mẫu".

**Duyệt lời chúc:** ở `/admin/guests` có tab "Lời chúc" (kèm số lời chúc chờ duyệt): duyệt, từ chối/ẩn, chuyển lại chờ duyệt hoặc xoá; có "Duyệt tất cả". Lời chúc chỉ hiện công khai trên thiệp sau khi được duyệt. Cần chạy một lần `supabase/migrations/0003_wish_moderation.sql` trong SQL Editor (cấp quyền bảng cho tài khoản admin; admin chỉ đổi được trạng thái, không sửa được nội dung lời chúc).
