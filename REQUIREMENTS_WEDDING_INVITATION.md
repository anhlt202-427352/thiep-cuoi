# PROJECT REQUIREMENTS — Wedding Invitation Website

> **Vai trò của bạn (Claude Code):** Bạn là Senior Frontend Engineer, UI/UX Designer và Full-stack Engineer. Hãy **xây dựng ngay một ứng dụng thiệp cưới online có thể chạy được**, không dừng ở việc tư vấn, phác thảo hay tạo mockup tĩnh. Người dùng chưa có kinh nghiệm frontend; ưu tiên code rõ ràng, dễ thay dữ liệu và hướng dẫn chạy trên Windows + VS Code. Hãy ra quyết định hợp lý với các thông tin còn thiếu, dùng dữ liệu demo và ghi chú TODO, **không hỏi lại trước khi tạo bản demo**.

## 1. Mục tiêu

Xây dựng website thiệp cưới riêng cho **Lê Tuấn Anh & Vũ Thị Quỳnh Trang**; tham khảo về tính năng, trải nghiệm và bố cục tại: https://www.aurorawedding.site/wedding-hanh-chi . **Không sao chép source code, hình ảnh, tài nguyên hoặc thiết kế độc quyền** của website tham khảo. Tạo thiết kế nguyên bản có chất lượng tương đương hoặc tốt hơn, mang tinh thần elegant / romantic / editorial / modern classic.

**Bắt buộc:**
1. Website hiển thị đẹp, tối ưu thực sự cho mobile (ưu tiên) và desktop; hỗ trợ tablet.
2. Có **demo hoàn chỉnh chạy ngay khi `npm install && npm run dev`**, không cần tài khoản Supabase hoặc khóa API; mọi section hiển thị bằng dữ liệu mẫu có sẵn.
3. Sau này chủ thiệp **chỉ cần thay dữ liệu, ảnh, nhạc, danh sách khách**, không phải sửa JSX/CSS và logic ứng dụng.
4. **Mỗi khách mời có thể nhận một URL riêng**; mở link sẽ hiện đúng tên khách, cách xưng hô, nhóm khách và lịch tiệc tương ứng.
5. Có RSVP và lời chúc hoạt động trong demo (lưu vào `localStorage`, kèm thông báo rõ đây chỉ là dữ liệu trình duyệt), đồng thời thiết kế sẵn adapter để sử dụng Supabase cho production.
6. Có hướng dẫn đầy đủ từ chạy local, cấu hình dữ liệu, import khách đến deploy Vercel.

## 2. Dữ liệu mặc định cho bản demo

Các thông tin đã xác định:

```yaml
couple:
  groom:
    fullName: "Lê Tuấn Anh"
    displayName: "Tuấn Anh"
    father: "Lê Bá Tứ"
    mother: "Đỗ Thị Hiền"
  bride:
    fullName: "Vũ Thị Quỳnh Trang"
    displayName: "Quỳnh Trang"
    father: "Vũ Văn Hoàn"
    mother: "Nguyễn Thị Quỳnh"

wedding:
  date: "2026-12-20"
  timezone: "Asia/Ho_Chi_Minh"
  guestArrivalTime: "10:00"
  ceremonyTime: "10:30"
  venueName: "Sân chung cư HHB"
  venueAddress: "Khu đô thị Tân Tây Đô, xã Ô Diên, Thành phố Hà Nội"
```

**Chú ý:** Lễ ăn hỏi dự kiến ngày 18/12/2026; đón dâu và tiệc cưới ngày 20/12/2026. Giờ/địa điểm chi tiết cho lễ ăn hỏi, đón dâu, và tiệc nhà gái **chưa xác nhận**; không tự điền như sự thật. Thiết kế dữ liệu có `status: draft | confirmed`, mặc định chỉ hiển thị lịch **confirmed** cho khách; cho phép thêm các sự kiện khác về sau. Nếu ngày hiện tại sau ngày cưới, countdown hiện trạng thái “Ngày vui đã diễn ra” thay vì số âm. Không tự bịa tài khoản ngân hàng, số điện thoại, link video hoặc tọa độ bản đồ.

Mặc định dùng ảnh demo **tự tạo theo CSS/SVG hoặc các placeholder hợp pháp trong project** (không hotlink ảnh của Aurora); phân biệt rõ ảnh demo, dễ thay bằng ảnh cưới thật. Phần QR mừng cưới để placeholder không chứa tài khoản thật và có thể ẩn toàn bộ.

## 3. Các trang / trải nghiệm

### 3.1. Trang thiệp chính `/`

Thiết kế dạng one-page storytelling, mượt mà, gồm các section sau (có thể sắp xếp lại để tối ưu trải nghiệm):

1. **Welcome / Cover / Hero:** tên cặp đôi, ngày cưới, ảnh hero, lời mời trang trọng. Có thể mở bằng animation tinh tế, không chặn nội dung hoặc bắt chờ quá lâu.
2. **Lời mời cá nhân hóa:** “Trân trọng kính mời [guest.displayName]” với cách xưng hô phù hợp. Khách không có token thấy “Quý khách” (chế độ xem chung).
3. **Gia đình hai bên:** hiển thị tên cô dâu/chú rể, phụ huynh hai bên; bố cục đọc tốt trên mobile.
4. **Our Story / About Us:** nội dung mẫu, có thể bật/tắt và sửa trong file cấu hình.
5. **Countdown:** đếm ngược ngày cưới theo múi giờ Việt Nam, cập nhật mỗi giây/phút phù hợp, không ra số âm.
6. **Timeline sự kiện:** giờ đón khách 10:00, làm lễ 10:30 ngày 20/12/2026; danh sách sự kiện mở rộng và lọc theo nhóm mời (`groom`, `bride`, `both`). Không hiển thị sự kiện nháp cho khách.
7. **Địa điểm & bản đồ:** tên/địa chỉ; nút “Chỉ đường” mở Google Maps bằng URL dựa trên địa chỉ được cấu hình, không hardcode tọa độ sai.
8. **Wedding Gallery:** ảnh cưới dạng grid/masonry hợp lý, lazy load, click mở lightbox, hỗ trợ bàn phím và vuốt trên mobile nếu thực tế làm được.
9. **Video:** khối tùy chọn, chỉ xuất hiện khi có URL hợp lệ; không autoplay có tiếng.
10. **RSVP:** người được mời xác nhận tham gia/không tham gia/chưa chắc, số người tham dự nếu được phép, ghi chú (ăn chay, thông tin cần hỗ trợ), thông báo thành công/thất bại.
11. **Guestbook:** gửi lời chúc, xem lời chúc được phê duyệt hoặc lời chúc mẫu trong demo; ngăn XSS, spam cơ bản, giới hạn độ dài.
12. **Wedding Gift:** tùy chọn hiển thị QR/tài khoản cô dâu & chú rể khi người dùng cung cấp; mặc định ẩn hoặc dùng placeholder có nhãn DEMO rất rõ.
13. **Footer:** lời cảm ơn, tên cặp đôi, ngày cưới.

**Tiện ích UX:** nút bật/tắt nhạc nền, thanh điều hướng anchor nhỏ gọn, nút về đầu trang tùy chọn, nút chia sẻ link, nút thêm lịch Google Calendar hoặc tải file `.ics` (ưu tiên `.ics` hoạt động), tránh popup/canvas/hiệu ứng gây khó dùng.

### 3.2. Thiệp cá nhân `/invite/:token`

Mẫu đường link: `https://<domain>/invite/g8Kp29xQ7dN4`.

- Tra cứu `token` trong danh sách khách; **không đưa tên, số điện thoại, thông tin riêng vào URL**.
- Khi hợp lệ: hiện đúng `displayName`, `salutation`, `guestGroup`, sự kiện được mời, số người tối đa, lời chào tuỳ chỉnh.
- Ví dụ khách: `Vợ chồng Phương – An` → “Trân trọng kính mời Vợ chồng Phương – An”. Chuẩn bị thêm demo `Anh Minh`, `Chị Hương cùng gia đình` và khách thuộc bên nhà gái.
- Link không hợp lệ: thông báo lịch sự, không lộ danh sách khách; có thể trở về `/`.
- RSVP tự gắn với guest ID/token, không yêu cầu khách nhập lại tên; nếu đã phản hồi thì hiển thị trạng thái trước đó và cho phép cập nhật theo chính sách cấu hình.
- Cùng một hệ giao diện và component với `/`, tránh làm hai trang độc lập.
- Có thể cấu hình text lời mời riêng theo khách hoặc theo nhóm; có chế độ preview từng nhóm.

### 3.3. Trang quản trị tối giản (production-ready design)

- **Không tạo trang admin công khai không xác thực** để đọc toàn bộ khách mời hoặc sửa RSVP.
- Ở **demo**, cung cấp trang `/demo` hoặc bảng điều khiển demo **chỉ sử dụng dữ liệu giả**, có nút xem các link mẫu và reset dữ liệu local; ghi rõ demo không đồng bộ giữa thiết bị.
- Với **production**, thiết kế `/admin` yêu cầu Supabase Auth và quyền admin; quản lý danh sách khách, số lượng mời, nhóm khách, token, RSVP và lời chúc; có import/export CSV UTF-8 tương thích Excel/Google Sheets, có mẫu CSV, kiểm tra trùng ID/token, validate dữ liệu. Nếu phạm vi MVP chưa đủ, triển khai backend schema và ghi backlog rõ, **không giả vờ dashboard được bảo vệ**.

## 4. Cấu hình dữ liệu (đây là yêu cầu kiến trúc quan trọng nhất)

Tất cả dữ liệu nội dung cần sửa phải tập trung trong một số file dễ hiểu, ví dụ:

```text
src/
  config/
    wedding.ts          # cặp đôi, gia đình, ngày/giờ, địa điểm, văn bản, theme, bật/tắt section
    theme.ts            # màu sắc, font, motion settings (nếu cần)
  data/
    demo-guests.ts      # khách mời GIẢ lập cho demo
    demo-wishes.ts      # lời chúc GIẢ lập cho demo
  components/
    ...                 # các section UI dùng chung
  pages/
    ...
  services/
    invitationService.ts
    rsvpService.ts
    guestbookService.ts
    demoAdapter.ts
    supabaseAdapter.ts
public/
  images/               # ảnh cưới thay thế tại đây
  music/                # nhạc hợp pháp do chủ thiệp cung cấp
  favicon.svg
.env.example
README.md
```

- Thiết kế TypeScript interfaces/types cho `WeddingConfig`, `WeddingEvent`, `Guest`, `RSVP`, `GuestbookEntry`, `GiftAccount`, `Media`.
- Có `sectionVisibility` và `featureFlags` để ẩn/hiện section mà không sửa component.
- Dùng cấu hình và dữ liệu có type, giá trị mặc định, validation cơ bản; không rải thông tin cá nhân nhiều file.
- Hỗ trợ tiếng Việt Unicode và font có đủ dấu; mọi văn bản cần tùy biến nên xuất phát từ config hoặc i18n dictionary, không hardcode rải rác.
- Dữ liệu demo là giả lập, tách riêng dữ liệu thực; tránh commit danh sách khách mời thật vào public repository hoặc bundle frontend.

### 4.1. Guest schema gợi ý

```ts
type GuestGroup = 'groom' | 'bride' | 'both';
type RSVPStatus = 'attending' | 'declined' | 'maybe' | 'pending';

interface Guest {
  id: string;
  token: string;                // random, đủ khó đoán, unique
  displayName: string;          // ví dụ: "Vợ chồng Phương – An"
  salutation?: string;          // ví dụ: "Trân trọng kính mời"
  guestGroup: GuestGroup;
  invitedEventIds: string[];
  maxAttendees: number;
  customMessage?: string;
}

interface RSVP {
  guestId: string;
  status: RSVPStatus;
  attendeeCount: number;
  note?: string;
  updatedAt: string;
}
```

**Không dùng token tăng dần và không dùng tên khách làm token.** Trong production sinh token ngẫu nhiên an toàn phía server. Không sử dụng `Math.random()` như cơ chế bảo mật. Ai có link có thể xem và RSVP theo quyền của link đó — không coi đây là đăng nhập hay danh tính xác minh.

## 5. Thiết kế giao diện / responsive

- Định hướng **editorial wedding / modern classic**: nền ivory/cream, text nâu charcoal, accent champagne/đỏ rượu nhấn nhẹ, nhiều white space, chữ serif cho heading và sans-serif dễ đọc cho body.
- Chữ đẹp nhưng **tiếng Việt có dấu phải hiển thị đúng**. Chọn Google Fonts hoặc font có giấy phép phù hợp, có fallback, tránh font script quá khó đọc.
- Hero desktop dùng bố cục rộng (có thể editorial split), mobile dùng ảnh portrait và bố cục dọc; không chỉ thu nhỏ desktop.
- Mobile-first, breakpoint dự kiến: 360px, 390px, 768px, 1024px, 1440px. Không tràn ngang, không vỡ layout, không có chữ đè lên ảnh gây khó đọc.
- Nút bấm chạm dễ dàng (ưu tiên >=44px), form dễ nhập trên mobile, modal/lightbox có nút đóng rõ ràng.
- Hiệu ứng reveal/scroll/parallax rất nhẹ; tôn trọng `prefers-reduced-motion`; không làm giảm FPS rõ rệt trên thiết bị trung bình.
- Ảnh ưu tiên WebP/AVIF được nén, `srcset`/responsive image khi phù hợp, lazy-load phần dưới màn hình. Ảnh hero ưu tiên tải sớm, tránh layout shift.
- Hạn chế dependency nặng, animation phụ thuộc JS quá nhiều, autoplay audio (trình duyệt thường chặn).
- Có accessibility cơ bản: semantic HTML, alt ảnh, contrast, focus state, bàn phím, aria-label cho nút icon.
- Trên chia sẻ Zalo/Facebook/Messenger có metadata Open Graph, `og:image`, title, description và favicon; nếu cần metadata riêng từng khách, giải thích giới hạn của SPA và thiết kế giải pháp server/SSR cho production, không cam kết sai.

## 6. RSVP, Guestbook và bảo mật dữ liệu

### Demo mode (bắt buộc hoạt động không cần backend)
- Dùng `localStorage` để lưu RSVP / lời chúc demo, có dữ liệu seed; render và chỉnh sửa ngay.
- Hiển thị nhãn rõ: **“Chế độ demo — dữ liệu chỉ lưu trong trình duyệt này, chưa được gửi tới chủ thiệp.”**
- Có nút reset demo. Không để demo mode vô tình bật trên bản production khi đã khai báo backend.

### Production mode (kiến trúc/triển khai ưu tiên)
- Supabase PostgreSQL cho guests, invited_events, rsvps, guestbook_entries; Supabase Auth cho admin.
- **Không để frontend dùng service role key**; các secret chỉ dùng server-side. Không truy vấn công khai toàn bộ bảng `guests` từ browser.
- Có RLS / server-side functions hoặc API endpoint giới hạn việc đọc thông tin khách theo token và cập nhật RSVP tương ứng; token nên được kiểm tra phía server. Tránh API để người dùng tùy ý sửa guestId.
- Guestbook: giới hạn độ dài, sanitize/render escape, rate-limit, trạng thái `pending/approved/rejected`; chỉ public lời chúc approved. Không hiển thị email/số điện thoại khách.
- RSVP: giới hạn `attendeeCount <= maxAttendees`, chỉ event được mời, validate phía server; trạng thái declined có attendeeCount = 0.
- Có migration SQL, hướng dẫn env, ví dụ `.env.example`, không commit `.env.local`.
- Nếu chưa thể triển khai đầy đủ Supabase trong một lượt, giữ demo hoạt động trọn vẹn và ghi rõ phần nào chưa xong trong README; tuyệt đối không dùng bảo mật giả (ẩn nút ở frontend không tính là bảo mật).

## 7. Trải nghiệm quản lý khách mời

- Người tổ chức có Google Sheets danh sách khách; cần workflow **export CSV → import → sinh token → xuất CSV có URL mời**.
- Gợi ý CSV input: `guest_id,display_name,salutation,guest_group,invited_event_ids,max_attendees,custom_message`.
- Gợi ý CSV output bổ sung: `token,invitation_url,rsvp_status,attendee_count`.
- Hỗ trợ dữ liệu có dấu và ký tự `–`, `/`, `&`; import phải xử lý UTF-8 và dấu phẩy trong giá trị khi có dấu ngoặc kép.
- Demo nên có nút sao chép URL riêng cho từng khách giả lập, dễ thử ngay cả trước khi deploy.
- Hạn chế lộ tên khách trong mạng xã hội/tìm kiếm: `noindex` cho route cá nhân; không đưa token cá nhân vào sitemap, không gửi token sang analytics bên thứ ba.

## 8. Stack và nguyên tắc kỹ thuật

**Ưu tiên:** Vite + React + TypeScript + Tailwind CSS + Motion (Framer Motion/Motion for React) + React Router + lucide-react; Supabase optional cho production; deploy Vercel. Dùng phiên bản thư viện hiện hành tương thích với nhau, ưu tiên tài liệu chính thức. Có thể thay thư viện nếu nêu được lý do, nhưng tránh over-engineering.

- Không yêu cầu Docker, VPS hay server tự quản trị để chạy demo.
- Phân tách component, data, domain types, services; không tạo `App.tsx` hàng nghìn dòng.
- Có lint, TypeScript typecheck và build thành công.
- Test luồng quan trọng (ít nhất unit hoặc integration test cho tra token, lọc event, RSVP validation; có test responsive/manual checklist).
- SPA deploy Vercel cần rewrite routes `/invite/:token` về `index.html` để refresh/deep-link không 404.
- Thời gian trong `Asia/Ho_Chi_Minh`; tránh lỗi timezone và date parsing.

## 9. Những gì Claude phải bàn giao NGAY

**Không chỉ trả lời bằng kế hoạch**. Hãy thực hiện tạo/sửa toàn bộ file trong repository hoặc thư mục làm việc hiện tại. Yêu cầu đầu ra:

1. **Ứng dụng có thể chạy ngay:** trang `/`, `/invite/:token` với 4–6 khách giả lập, `/demo` để thử các link, responsive mobile & desktop.
2. **Giao diện demo có chất lượng trình diễn:** đầy đủ section, ảnh placeholder có chủ đích và hiệu ứng đẹp, không chỉ là text trắng trên nền trống.
3. **Dữ liệu cưới cấu hình tập trung** trong `src/config/wedding.ts` và ảnh thay trong `public/images`.
4. **RSVP và guestbook demo hoạt động** với localStorage và ghi chú demo rõ ràng.
5. **Cơ chế backend production được tách adapter**; nếu đã triển khai Supabase thì có migration/policy/API đầy đủ, nếu chưa thì README chỉ rõ cách kích hoạt sau.
6. **README.md bằng tiếng Việt** gồm: prerequisite Node.js, lệnh cài/chạy/build/test, cấu trúc project, sửa tên/ngày/giờ/địa điểm, thay ảnh, thêm nhạc, nhập CSV khách, test link cá nhân, deploy Vercel, cấu hình env, production readiness checklist.
7. **`.env.example`, CSV mẫu**, demo data và `vercel.json` nếu cần.
8. Chạy `npm install`, `npm run build`, `npm run lint` (và test nếu có), tự sửa các lỗi phát hiện được trước khi báo hoàn tất.
9. Cuối cùng báo lại **những file đã tạo, lệnh chạy, demo token/URL, những phần đã hoàn thành và những phần còn là TODO**. Không tuyên bố đã deploy hoặc kết nối Supabase nếu chưa thật sự thực hiện.

## 10. Tiêu chí nghiệm thu (Acceptance Criteria)

- [ ] Clone/open source và chạy `npm install && npm run dev` thành công không cần env key.
- [ ] `/` hiện đủ nội dung demo và không có lỗi console nghiêm trọng.
- [ ] `/invite/<valid-token>` hiện đúng tên khách, đúng nhóm lịch mời, đúng số người tối đa.
- [ ] `/invite/<invalid-token>` có trạng thái lỗi thân thiện, không lộ guest list.
- [ ] RSVP demo cập nhật được, reload vẫn còn trạng thái trong cùng trình duyệt; declined = 0 người.
- [ ] Guestbook demo thêm lời chúc và render an toàn.
- [ ] Trang hiển thị tốt ở 360, 390, 768, 1024 và 1440px, không xuất hiện horizontal overflow.
- [ ] Chuyển đổi mobile/desktop không mất tính năng; menu, gallery, nút nhạc, bản đồ hoạt động.
- [ ] Có trạng thái loading/error/empty phù hợp; video/gift section ẩn khi chưa cấu hình.
- [ ] Countdown không âm sau ngày 20/12/2026.
- [ ] Chỉ sửa `wedding.ts` và thay file ảnh là có thể đổi nội dung cưới mà không cần sửa JSX.
- [ ] Build production thành công; reload deep link không 404 trên Vercel.
- [ ] Không có API key nhạy cảm hoặc dữ liệu khách thật trong repo/public frontend bundle.
- [ ] README giải thích ranh giới giữa **demo localStorage** và **production thực sự nhận RSVP tập trung**.

## 11. Thứ tự triển khai để không mắc kẹt

1. Scaffold app, cài deps, theme và routing.
2. Khai báo config/data mẫu có type; tạo demo adapter.
3. Hoàn thiện UI responsive cho tất cả section bằng dữ liệu mẫu.
4. Route cá nhân hóa và cơ chế lọc sự kiện theo guest.
5. RSVP/Guestbook demo + demo playground + validation.
6. Test, sửa lỗi, build và README.
7. Sau khi bản demo chạy tốt, mới bổ sung Supabase production, admin authentication, import/export khách mời thật và deploy.

**Quan trọng:** Nếu thiếu thời gian/tokens, ưu tiên giao **một MVP demo chạy được hoàn chỉnh** trước; không dừng ở pseudo-code, mô tả cấu trúc hay placeholder cho các chức năng cốt lõi. Thực hiện trực tiếp trong project. Sử dụng kỹ năng kỹ thuật của bạn để chọn mặc định hợp lý, chỉ đánh dấu những thông tin người dùng phải cung cấp sau.
