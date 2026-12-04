import type { WeddingConfig } from '../types';

/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  FILE CẤU HÌNH CHÍNH — đây là nơi duy nhất bạn cần sửa nội dung  ║
 * ╚══════════════════════════════════════════════════════════════════╝
 *
 * - Sửa chữ nằm giữa dấu nháy "..." hoặc '...'. Đừng xoá dấu nháy, dấu phẩy ở cuối dòng.
 * - Muốn ẩn một phần của trang: đổi `true` thành `false` trong `sectionVisibility`.
 * - Ảnh: thay file trong thư mục public/images (giữ nguyên tên file) hoặc đổi đường dẫn bên dưới.
 * - Những chỗ có chữ "TODO" là thông tin bạn cần bổ sung/xác nhận.
 */
export const wedding: WeddingConfig = {
  // ───────────────────────── Thông tin website (hiện khi chia sẻ link) ─────────────────────────
  site: {
    title: 'Thiệp cưới Tuấn Anh & Quỳnh Trang',
    description: 'Trân trọng kính mời bạn đến chung vui trong ngày cưới của Tuấn Anh & Quỳnh Trang, tháng 12/2026.',
    // TODO: điền địa chỉ website sau khi deploy (hoặc đặt biến VITE_SITE_URL), ví dụ 'https://ten-cua-ban.vercel.app'
    url: '',
    // Ảnh hiện khi chia sẻ qua Zalo/Facebook (kích thước khuyến nghị 1200×630). Thay file public/og-image.png
    ogImage: '/og-image.png',
  },

  // ───────────────────────── Cặp đôi & gia đình ─────────────────────────
  couple: {
    groom: {
      fullName: 'Lê Tuấn Anh',
      displayName: 'Tuấn Anh',
      father: 'Lê Bá Tứ',
      mother: 'Đỗ Thị Hiền',
    },
    bride: {
      fullName: 'Vũ Thị Quỳnh Trang',
      displayName: 'Quỳnh Trang',
      father: 'Vũ Văn Hoàn',
      mother: 'Nguyễn Thị Quỳnh',
    },
    hashtag: '#TuanAnhQuynhTrang',
    // Hình trái tim thay dấu "&" giữa hai tên: 'solid' (đặc) | 'outline' (viền) | 'double' (hai trái tim) | 'ornate' (hoa văn)
    heartStyle: 'solid',
  },

  // ───────────────────────── Ngày giờ & địa điểm chính (đã xác nhận) ─────────────────────────
  wedding: {
    date: '2026-12-20',
    timezone: 'Asia/Ho_Chi_Minh',
    utcOffset: '+07:00',
    // Ngày hiển thị ở ảnh bìa/chân trang và mốc đếm ngược lấy theo các sự kiện trong `events` bên dưới
    // (nhà trai 20/12, nhà gái 19/12; trang chung đếm tới sự kiện sắp diễn ra gần nhất).
    // `date` + `ceremonyTime` chỉ được dùng làm mốc dự phòng khi khách không có sự kiện nào.
    // Giữ `ceremonyTime`/`guestArrivalTime` trùng với giờ của sự kiện 'ceremony'/'welcome-guests' của nhà trai.
    guestArrivalTime: '10:00',
    ceremonyTime: '10:30',
    calendarDurationMinutes: 120,
  },

  // ───────────────────────── Địa điểm (nhà trai, nhà gái…) ─────────────────────────
  // Mỗi khách chỉ được mời đến MỘT nhà: danh sách sự kiện khách nhìn thấy quyết định địa điểm họ thấy.
  // `coordinates` là toạ độ do chủ thiệp cung cấp (độ thập phân); có thì nút "Chỉ đường" dùng toạ độ,
  // không có thì dùng tên + địa chỉ. Muốn thêm địa điểm: sao chép một khối { ... } và đổi id.
  venues: [
    {
      id: 'groom-hhb',
      name: 'Sân chung cư HHB',
      address: 'Khu đô thị Tân Tây Đô, xã Ô Diên, Thành phố Hà Nội',
      coordinates: { lat: 21.074938, lng: 105.702338 },
      note: '', // TODO (tuỳ chọn): ghi chú cho khách, ví dụ chỉ dẫn gửi xe
    },
    {
      id: 'bride-home',
      name: 'Nhà gái', // TODO: đổi thành tên địa điểm/gia đình thật nếu muốn (hiện là tên tạm)
      address: 'Xóm Ngõ Giữa, xã Dân Hòa, thành phố Hà Nội',
      // 20°48'31.4"N 105°45'29.6"E
      coordinates: { lat: 20.808722, lng: 105.758222 },
      note: '',
    },
  ],

  // ───────────────────────── Danh sách sự kiện ─────────────────────────
  // status: 'confirmed' = hiển thị cho khách | 'draft' = ẨN (chưa xác nhận)
  // audience: 'groom' = khách nhà trai | 'bride' = khách nhà gái | 'both' = mọi khách
  // venueId: id trong `venues` phía trên (bắt buộc với sự kiện confirmed)
  // Thêm sự kiện mới: sao chép một khối { ... } rồi đổi id (không trùng nhau).
  // Khách chỉ thấy sự kiện có id nằm trong cột invited_event_ids của họ.
  events: [
    {
      id: 'welcome-guests',
      title: 'Đón khách',
      description: 'Quý khách vào chỗ, dùng trà nước, thưởng thức âm nhạc chào mừng và chụp ảnh cùng gia đình.',
      date: '2026-12-20',
      time: '10:00',
      venueId: 'groom-hhb',
      audience: 'groom',
      status: 'confirmed',
    },
    {
      id: 'ceremony',
      title: 'Lễ thành hôn & tiệc cưới',
      description: 'Nghi lễ thành hôn, chung vui cùng gia đình nhà trai.',
      date: '2026-12-20',
      time: '10:30',
      venueId: 'groom-hhb',
      audience: 'groom',
      status: 'confirmed',
    },
    {
      id: 'bride-welcome',
      title: 'Đón khách',
      description: 'Tiệc chung vui tại nhà gái.',
      date: '2026-12-19',
      time: '07:00',
      venueId: 'bride-home',
      audience: 'bride',
      status: 'confirmed',
    },
    {
      id: 'bride-party',
      title: 'Tiệc mừng nhà gái',
      description: 'Tiệc chung vui tại nhà gái.',
      date: '2026-12-19',
      time: '09:30',
      venueId: 'bride-home',
      audience: 'bride',
      status: 'confirmed',
    },
    // ── Các sự kiện dưới đây CHƯA XÁC NHẬN nên đang ở trạng thái 'draft' (khách không nhìn thấy) ──
    {
      id: 'engagement',
      title: 'Lễ ăn hỏi',
      description: 'Lễ ăn hỏi tại nhà gái',
      date: '2026-12-19',
      time: '08:00', // TODO: điền giờ chính thức
      venueId: 'bride-home', // TODO: chọn địa điểm khi đã chốt
      audience: 'bride',
      status: 'confirmed',
    },
    {
      id: 'bride-pickup',
      title: 'Lễ đón dâu',
      description: 'Ngày 20/12/2026 — giờ giấc chi tiết sẽ cập nhật.',
      date: '2026-12-20',
      time: '07:00', // TODO: điền giờ chính thức
      venueId: 'bride-home', // TODO: chọn địa điểm khi đã chốt
      audience: 'groom',
      status: 'confirmed',
    },
  ],

  // ───────────────────────── Ảnh ─────────────────────────
  // Ảnh gốc (nặng) để trong public/images; ảnh đã nén cho web nằm ở public/images/web (khoảng 150 KB/ảnh).
  // Đường dẫn bắt đầu bằng '/' và chính xác từng chữ (kể cả hoa/thường). Muốn đổi ảnh bìa: đổi `src` của heroImage.
  heroImage: {
    src: '/images/web/photo-20.jpg',
    alt: 'Ảnh cưới Tuấn Anh và Quỳnh Trang',
    width: 1067,
    height: 1600,
  },
  // Ảnh thứ hai xếp chồng nghiêng ở góc dưới phải ảnh bìa. Nên là ảnh cận cảnh (khác ảnh bìa là ảnh toàn thân). Xoá khối này nếu chỉ muốn một ảnh.
  heroImageSecondary: {
    src: '/images/web/photo-19.jpg',
    alt: 'Ảnh cưới Tuấn Anh và Quỳnh Trang (cận cảnh)',
    width: 1067,
    height: 1600,
  },
  gallery: [
    { src: '/images/web/photo-01.jpg', alt: 'Ảnh cưới Tuấn Anh và Quỳnh Trang', width: 1067, height: 1600 },
    { src: '/images/web/photo-02.jpg', alt: 'Ảnh cưới Tuấn Anh và Quỳnh Trang', width: 1067, height: 1600 },
    { src: '/images/web/photo-03.jpg', alt: 'Ảnh cưới Tuấn Anh và Quỳnh Trang', width: 1067, height: 1600 },
    { src: '/images/web/photo-04.jpg', alt: 'Ảnh cưới Tuấn Anh và Quỳnh Trang', width: 1067, height: 1600 },
    { src: '/images/web/photo-05.jpg', alt: 'Ảnh cưới Tuấn Anh và Quỳnh Trang', width: 1067, height: 1600 },
    // { src: '/images/web/photo-06.jpg', alt: 'Ảnh cưới Tuấn Anh và Quỳnh Trang', width: 1067, height: 1600 },
    { src: '/images/web/photo-07.jpg', alt: 'Ảnh cưới Tuấn Anh và Quỳnh Trang', width: 1067, height: 1600 },
    { src: '/images/web/photo-08.jpg', alt: 'Ảnh cưới Tuấn Anh và Quỳnh Trang', width: 1067, height: 1600 },
    { src: '/images/web/photo-09.jpg', alt: 'Ảnh cưới Tuấn Anh và Quỳnh Trang', width: 1067, height: 1600 },
    // { src: '/images/web/photo-10.jpg', alt: 'Ảnh cưới Tuấn Anh và Quỳnh Trang', width: 1067, height: 1600 },
    { src: '/images/web/photo-11.jpg', alt: 'Ảnh cưới Tuấn Anh và Quỳnh Trang', width: 1067, height: 1600 },
    { src: '/images/web/photo-12.jpg', alt: 'Ảnh cưới Tuấn Anh và Quỳnh Trang', width: 1600, height: 1067 },
    // { src: '/images/web/photo-13.jpg', alt: 'Ảnh cưới Tuấn Anh và Quỳnh Trang', width: 1067, height: 1600 },
    { src: '/images/web/photo-14.jpg', alt: 'Ảnh cưới Tuấn Anh và Quỳnh Trang', width: 1067, height: 1600 },
    { src: '/images/web/photo-15.jpg', alt: 'Ảnh cưới Tuấn Anh và Quỳnh Trang', width: 1067, height: 1600 },
    { src: '/images/web/photo-16.jpg', alt: 'Ảnh cưới Tuấn Anh và Quỳnh Trang', width: 1067, height: 1600 },
    { src: '/images/web/photo-17.jpg', alt: 'Ảnh cưới Tuấn Anh và Quỳnh Trang', width: 1067, height: 1600 },
    { src: '/images/web/photo-18.jpg', alt: 'Ảnh cưới Tuấn Anh và Quỳnh Trang', width: 1600, height: 1067 },
    // { src: '/images/web/photo-19.jpg', alt: 'Ảnh cưới Tuấn Anh và Quỳnh Trang', width: 1600, height: 1067 },
    // { src: '/images/web/photo-20.jpg', alt: 'Ảnh cưới Tuấn Anh và Quỳnh Trang', width: 1600, height: 1067 },
    { src: '/images/web/photo-21.jpg', alt: 'Ảnh cưới Tuấn Anh và Quỳnh Trang', width: 1601, height: 1067 },
    { src: '/images/web/photo-22.jpg', alt: 'Ảnh cưới Tuấn Anh và Quỳnh Trang', width: 1067, height: 1600 },
    { src: '/images/web/photo-23.jpg', alt: 'Ảnh cưới Tuấn Anh và Quỳnh Trang', width: 1600, height: 1067 },
    // { src: '/images/web/photo-24.jpg', alt: 'Ảnh cưới Tuấn Anh và Quỳnh Trang', width: 1067, height: 1600 },
  ],

  // ───────────────────────── Câu chuyện của chúng mình ─────────────────────────
  // Lời của cô dâu và chú rể (mỗi mục = một khối lời nhắn; label = nhãn nhỏ, title = tên người viết).
  // Muốn ẩn cả phần này: đặt sectionVisibility.story = false.
  story: {
    items: [
      {
        label: 'Lời cô dâu',
        title: 'Quỳnh Trang',
        text: 'Mình gặp nhau không quá sớm cũng chẳng quá muộn, vừa đủ trưởng thành để biết trân trọng người bên cạnh, vừa đủ thời gian để biết yêu và được yêu. Quãng thời gian sau này mong hai ta vẫn sẽ nắm tay nhau thật chặt để trải qua mọi buồn vui của cuộc đời nhé! Cảm ơn gia đình và bạn bè chúc phúc cho chúng mình.',
      },
      {
        label: 'Lời chú rể',
        title: 'Tuấn Anh',
        text: 'Có người từng nhắn nhủ anh rằng, biết đâu một ngày nào đó anh sẽ nhận ra bông hồng của mình đang ở rất gần. Và thật may mắn, anh đã tìm thấy bông hồng ấy. Anh mong rằng những năm tháng sau này, dù cuộc sống có đổi thay, chúng mình vẫn luôn dành cho nhau sự dịu dàng, bao dung và trân trọng như thuở ban đầu. Cùng nhau biến những ngày bình dị thành một cuộc đời đáng nhớ, em nhé!',
      },
    ],
  },

  // ───────────────────────── Video (tuỳ chọn) ─────────────────────────
  // Dán link YouTube/Vimeo hoặc file .mp4 (https). Để trống '' = ẩn phần Video.
  video: { url: '', title: 'Phóng sự cưới' },

  // ───────────────────────── Nhạc nền ─────────────────────────
  // Để trống '' → ẩn nút nhạc.
  // Dùng nhạc riêng: chép file vào public/music và điền, ví dụ '/music/wedding.mp3' (chỉ dùng nhạc bạn có quyền sử dụng).
  music: { src: '/music/wedding.mp3', title: 'Nhạc nền', autoplay: true }, // autoplay: tự bật nhạc khi khách bấm "Mở thiệp"

  // ───────────────────────── Bật / tắt từng phần ─────────────────────────
  sectionVisibility: {
    family: true,
    story: true,
    countdown: true,
    timeline: true,
    venue: true,
    gallery: true,
    video: true, // vẫn tự ẩn nếu video.url để trống
    rsvp: true,
    guestbook: true,
  },
  featureFlags: {
    music: true,
    fallingPetals: true, // cánh hồng rơi trên thiệp
    envelope: true, // hiệu ứng mở phong bì khi vào thiệp
    shareButton: true,
    calendarButtons: true,
    backToTop: true,
    generalPage: false, // false = ai mở địa chỉ gốc (không có link riêng) chỉ thấy trang trống; true = hiện thiệp chung
  },

  // ───────────────────────── Quy tắc RSVP & lời chúc ─────────────────────────
  rsvp: {
    allowUpdate: true, // false = khách chỉ được phản hồi một lần
    noteMaxLength: 300,
    // Số người tối đa mỗi thiệp nếu danh sách khách không ghi riêng (cột max_attendees). Không hiển thị cho khách.
    defaultMaxAttendees: 20,
  },
  guestbook: {
    nameMaxLength: 60,
    messageMinLength: 3,
    messageMaxLength: 500,
    cooldownSeconds: 20,
    initialVisible: 6,
    tickerMinCount: 4, // băng chuyền lời chúc chỉ tự trượt khi có từ ngần này lời chúc trở lên
    tickerMax: 30, // số lời chúc mới nhất đưa vào băng chuyền (xem đủ bằng nút "Xem tất cả")
  },

  // ───────────────────────── Toàn bộ chữ trên giao diện ─────────────────────────
  texts: {
    brandInitials: { first: 'A', second: 'T' },
    nav: {
      home: 'Trang chủ',
      family: 'Gia đình',
      story: 'Lời của chúng mình',
      countdown: 'Đếm ngược',
      timeline: 'Lịch trình',
      venue: 'Địa điểm',
      gallery: 'Album ảnh',
      video: 'Video',
      rsvp: 'Xác nhận tham dự',
      guestbook: 'Sổ lưu bút',
    },
    // Phong bì mở đầu: ảnh trong phong bì chính là ảnh bìa (heroImage) nên bay thẳng về ảnh bìa khi mở
    envelope: {
      title: 'Ngày chung đôi',
      open: 'Mở thiệp',
    },
    hero: {
      eyebrow: 'Thiệp mời cưới',
      // Câu mời ở ảnh bìa, tuỳ theo nhà mà khách được mời. Có thể dùng {name} {salutation} {pronoun} {display_suffix} {groom} {bride}.
      // Muốn một khách có câu riêng: điền cột hero_message trong danh sách khách.
      invitation: '{salutation} {pronoun} {display_suffix} đến chung vui cùng Trang và Tuấn Anh nhé!',
      invitationByHouse: {
        groom: '{salutation} {pronoun} {display_suffix} đến chung vui cùng Trang và Tuấn Anh nhé!',
        bride: '{salutation} {pronoun} {display_suffix} đến chung vui cùng Trang và Tuấn Anh nhé!',
      },
      scrollHint: 'Cuộn xuống',
      cta: 'Xem thiệp mời',
    },
    invitation: {
      defaultSalutation: 'Trân trọng kính mời',
      // Cách xưng hô thay cho {pronoun} trong các câu mời; mỗi khách có thể riêng (cột pronoun trong danh sách khách)
      defaultPronoun: 'bạn',
      generalGuestName: 'Quý khách',
      defaultMessage: 'Sự hiện diện của {pronoun} là niềm vui và niềm vinh hạnh của gia đình chúng tôi.',
      groupMessages: {
        groom: 'Rất mong {pronoun} đến chung vui cùng gia đình nhà trai trong ngày trọng đại này.',
        bride: 'Rất mong {pronoun} đến chung vui cùng gia đình nhà gái trong ngày trọng đại này.',
      },
      invitedLabel: 'Quý khách được mời tham dự',
    },
    family: {
      title: 'Hai gia đình',
      subtitle: 'Với niềm hạnh phúc và lòng biết ơn, hai gia đình xin báo tin vui',
      groomSide: 'Nhà trai',
      brideSide: 'Nhà gái',
      groomRole: 'Chú rể',
      brideRole: 'Cô dâu',
      sonOf: 'Con trai',
      daughterOf: 'Con gái',
      fatherLabel: 'Ông',
      motherLabel: 'Bà',
    },
    story: { title: 'Lời của chúng mình', subtitle: 'Đôi lời cô dâu và chú rể gửi tới những người thương yêu' },
    countdown: {
      title: 'Đếm ngược đến ngày vui',
      subtitle: 'Từng phút trôi qua là thêm một chút gần hơn với ngày vui',
      // Lịch tháng: {month}/{year} lấy theo ngày sự kiện; weekdays bắt đầu từ Thứ Hai
      calendarTitle: 'Tháng {month} · {year}',
      calendarMarked: 'Ngày được đánh dấu',
      weekdays: ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'],
      // Dòng nhỏ dưới tiêu đề đếm ngược. Để '' = ẩn. Có thể dùng {event} {time} {date}, ví dụ 'Đang đếm tới: {event} · {time}, {date}'
      untilEvent: '',
      done: 'Ngày vui đã diễn ra',
      doneSub: 'Cảm ơn quý khách đã đồng hành và gửi những lời chúc tốt đẹp đến gia đình.',
      days: 'Ngày',
      hours: 'Giờ',
      minutes: 'Phút',
      seconds: 'Giây',
    },
    timeline: {
      title: 'Lịch trình ngày cưới',
      subtitle: 'Những mốc thời gian đáng chú ý',
      draftBadge: 'Dự kiến — chưa xác nhận',
      pendingNote: 'Một số nghi lễ khác đang được hoàn tất. Lịch chi tiết sẽ được gửi riêng đến những vị khách được mời.',
      generalNote: 'Mỗi thiệp mời ghi rõ lịch dành riêng cho từng khách. Vui lòng mở link mời cá nhân mà gia đình đã gửi để xem đúng lịch của bạn.',
      empty: 'Lịch trình sẽ được cập nhật sớm.',
    },
    hosts: { groom: 'Nhà trai', bride: 'Nhà gái', both: 'Hai gia đình' },
    venue: {
      title: 'Địa điểm tổ chức',
      subtitle: 'Hân hạnh được đón tiếp quý khách tại',
      directions: 'Chỉ đường',
      showMap: 'Xem bản đồ',
      hideMap: 'Ẩn bản đồ',
      copyAddress: 'Sao chép địa chỉ',
      copied: 'Đã sao chép',
      openInMaps: 'Mở trong Maps',
      mapLoading: 'Bản đồ do Google Maps cung cấp, chỉ tải khi bạn bấm xem.',
    },
    gallery: {
      title: 'Album ảnh cưới',
      subtitle: 'Những khoảnh khắc chúng mình trân quý',
      swipeHint: 'Vuốt ngang để xem thêm · chạm vào ảnh để xem lớn',
      close: 'Đóng',
      prev: 'Ảnh trước',
      next: 'Ảnh sau',
    },
    video: { title: 'Video cưới', subtitle: 'Một chút kỷ niệm để bạn xem', play: 'Phát video' },
    rsvp: {
      title: 'Xác nhận tham dự',
      subtitle: 'Rất mong nhận được xác nhận tham dự của quý khách để công tác đón tiếp được chu đáo.',
      needLinkTitle: 'Cần link mời cá nhân',
      needLinkText: 'Phần xác nhận tham dự dành cho khách có link mời riêng. Nếu chưa nhận được, xin quý khách vui lòng liên hệ gia đình để được gửi lại.',
      attending: 'Tôi sẽ tham dự',
      declined: 'Rất tiếc không thể tham dự',
      attendeeCount: 'Số người tham dự',
      note: 'Ghi chú (không bắt buộc)',
      notePlaceholder: 'Ví dụ: có người ăn chay, cần hỗ trợ chỗ ngồi…',
      submit: 'Gửi xác nhận',
      update: 'Cập nhật phản hồi',
      saving: 'Đang gửi…',
      success: 'Gia đình xin trân trọng cảm ơn và đã ghi nhận xác nhận tham dự của quý khách.',
      successDeclined: 'Gia đình đã ghi nhận. Rất tiếc không được đón tiếp quý khách, kính chúc quý khách luôn bình an và mong sớm có dịp gặp lại.',
      error: 'Chưa gửi được phản hồi. Vui lòng thử lại.',
      alreadyResponded: 'Quý khách đã phản hồi',
      lastUpdated: 'Cập nhật lần cuối',
      locked: 'Xác nhận của quý khách đã được ghi nhận và không thể thay đổi. Nếu cần điều chỉnh, xin vui lòng liên hệ gia đình.',
    },
    guestbook: {
      title: 'Sổ lưu bút',
      subtitle: 'Gửi đôi lời chúc đến cô dâu chú rể',
      name: 'Tên của quý khách',
      message: 'Lời chúc',
      messagePlaceholder: 'Viết lời chúc của quý khách ở đây…',
      submit: 'Gửi lời chúc',
      sending: 'Đang gửi…',
      success: 'Cảm ơn bạn đã gửi lời chúc!',
      empty: 'Chưa có lời chúc nào. Hãy là người đầu tiên!',
      loading: 'Đang tải lời chúc…',
      loadError: 'Chưa tải được lời chúc.',
      showMore: 'Xem thêm lời chúc',
      pendingNote: 'Lời chúc sẽ hiển thị sau khi chủ thiệp duyệt.',
      tickerPause: 'Tạm dừng',
      tickerResume: 'Tiếp tục',
      viewAll: 'Xem tất cả lời chúc',
      viewTicker: 'Quay lại dạng trượt',
    },
    footer: {
      thanks: 'Cảm ơn quý khách đã dành thời gian và tình cảm cho gia đình.',
      signature: 'Hẹn gặp quý khách trong ngày vui!',
    },
    share: { share: 'Chia sẻ', copied: 'Đã sao chép link', text: 'Thiệp cưới của {names}' },
    calendar: { google: 'Thêm vào Google Calendar', ics: 'Tải file lịch (.ics)', title: 'Đám cưới {names}' },
    music: { on: 'Bật nhạc nền', off: 'Tắt nhạc nền' },
    errors: {
      invalidInviteTitle: 'Không tìm thấy thiệp mời này',
      invalidInviteText: 'Đường link có thể bị sai hoặc không còn hiệu lực. Quý khách vui lòng kiểm tra lại link hoặc liên hệ chủ thiệp nhé.',
      backHome: 'Về trang thiệp chung',
      loadingInvite: 'Đang mở thiệp…',
      loadFailed: 'Chưa mở được thiệp. Vui lòng kiểm tra kết nối và thử lại.',
      retry: 'Thử lại',
      notFoundTitle: 'Không tìm thấy trang',
      notFoundText: 'Trang bạn tìm không tồn tại.',
    },
  },
};
