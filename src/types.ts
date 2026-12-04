// Các kiểu dữ liệu dùng chung. Bạn thường KHÔNG cần sửa file này.

export type GuestGroup = 'groom' | 'bride' | 'both';
export type RSVPStatus = 'attending' | 'declined' | 'pending';
export type EventStatus = 'draft' | 'confirmed';
export type WishStatus = 'pending' | 'approved' | 'rejected';
/** Kiểu hình trái tim thay cho dấu "&" giữa tên cô dâu và chú rể */
export type HeartStyle = 'solid' | 'outline' | 'double' | 'ornate';

export interface Person {
  fullName: string;
  displayName: string;
  father: string;
  mother: string;
}

export interface WeddingEvent {
  id: string;
  title: string;
  description?: string;
  /** Định dạng YYYY-MM-DD (giờ Việt Nam) */
  date: string;
  /** Định dạng HH:mm (giờ Việt Nam) */
  time: string;
  endTime?: string;
  /** id của địa điểm trong `venues` (bắt buộc với sự kiện đã confirmed) */
  venueId?: string;
  /** Sự kiện dành cho nhóm khách nào */
  audience: GuestGroup;
  /** Chỉ sự kiện "confirmed" mới hiển thị cho khách */
  status: EventStatus;
}

export interface Media {
  src: string;
  alt: string;
  caption?: string;
  width: number;
  height: number;
}

export interface Venue {
  id: string;
  name: string;
  address: string;
  note?: string;
  /** Toạ độ (độ thập phân) do chủ thiệp cung cấp; nếu có, nút "Chỉ đường" dùng toạ độ này */
  coordinates?: { lat: number; lng: number };
}

export interface Guest {
  id: string;
  token: string;
  displayName: string;
  salutation?: string;
  guestGroup: GuestGroup;
  invitedEventIds: string[];
  maxAttendees: number;
  customMessage?: string;
  /** Câu mời riêng ở ảnh bìa (tuỳ chọn). Hỗ trợ {name} {salutation} {groom} {bride}. */
  heroMessage?: string;
  /** Cụm phụ hiện nhỏ dưới tên trên thẻ lời mời, ví dụ "và người thương", "cùng gia đình" (tuỳ chọn). */
  displaySuffix?: string;
  /** Cách xưng hô thay cho "bạn" trong câu mời, ví dụ "anh", "chị", "cô chú", "hai bạn" (tuỳ chọn). */
  pronoun?: string;
}

export interface RSVP {
  guestId: string;
  status: RSVPStatus;
  attendeeCount: number;
  note?: string;
  updatedAt: string;
}

export interface GuestbookEntry {
  id: string;
  name: string;
  message: string;
  createdAt: string;
  status: WishStatus;
}

export interface StoryItem {
  title: string;
  text: string;
  /** Nhãn nhỏ phía trên, ví dụ "Lần đầu gặp nhau" (tuỳ chọn) */
  label?: string;
}

export type SectionKey =
  | 'family'
  | 'story'
  | 'countdown'
  | 'timeline'
  | 'venue'
  | 'gallery'
  | 'video'
  | 'rsvp'
  | 'guestbook';

export interface WeddingConfig {
  site: { title: string; description: string; url: string; ogImage: string };
  couple: { groom: Person; bride: Person; hashtag?: string; heartStyle: HeartStyle };
  wedding: {
    date: string;
    timezone: string;
    /** Độ lệch múi giờ so với UTC. Việt Nam không có giờ mùa hè nên cố định +07:00 */
    utcOffset: string;
    guestArrivalTime: string;
    ceremonyTime: string;
    /** Thời lượng mặc định (phút) khi thêm vào lịch nếu sự kiện không có endTime */
    calendarDurationMinutes: number;
  };
  /** Danh sách địa điểm (nhà trai, nhà gái…). Sự kiện tham chiếu qua venueId */
  venues: Venue[];
  events: WeddingEvent[];
  heroImage: Media;
  /** Ảnh thứ hai xếp chồng nghiêng lên ảnh bìa (tuỳ chọn). Bỏ đi = chỉ hiện một ảnh. */
  heroImageSecondary?: Media;
  story: { items: StoryItem[] };
  gallery: Media[];
  video: { url: string; title: string };
  music: {
    /** Đường dẫn file nhạc trong public/music, ví dụ /music/wedding.mp3. Để trống = ẩn nút nhạc */
    src: string;
    title: string;
    /** true = tự bật nhạc khi khách bấm "Mở thiệp" (hoặc chạm vào trang lần đầu) */
    autoplay: boolean;
  };
  sectionVisibility: Record<SectionKey, boolean>;
  featureFlags: {
    music: boolean;
    fallingPetals: boolean;
    envelope: boolean;
    shareButton: boolean;
    calendarButtons: boolean;
    backToTop: boolean;
    /** false = trang chung `/` để trống, chỉ link riêng /invite/<token> mới hiện thiệp */
    generalPage: boolean;
  };
  rsvp: {
    allowUpdate: boolean;
    noteMaxLength: number;
    /** Số người tối đa mỗi thiệp mời nếu khách không có giá trị riêng */
    defaultMaxAttendees: number;
  };
  guestbook: {
    nameMaxLength: number;
    messageMinLength: number;
    messageMaxLength: number;
    /** Số giây tối thiểu giữa hai lời chúc từ cùng một trình duyệt */
    cooldownSeconds: number;
    initialVisible: number;
    /** Băng chuyền chỉ chạy khi có ít nhất ngần này lời chúc */
    tickerMinCount: number;
    /** Số lời chúc mới nhất đưa vào băng chuyền */
    tickerMax: number;
  };
  texts: {
    brandInitials: { first: string; second: string };
    nav: Record<SectionKey | 'home', string>;
    hero: { eyebrow: string; invitation: string; invitationByHouse: { groom: string; bride: string }; scrollHint: string; cta: string };
    envelope: { title: string; open: string };
    invitation: {
      defaultSalutation: string;
      defaultPronoun: string;
      generalGuestName: string;
      defaultMessage: string;
      groupMessages: Partial<Record<GuestGroup, string>>;
      invitedLabel: string;
    };
    family: { title: string; subtitle: string; groomSide: string; brideSide: string; groomRole: string; brideRole: string; sonOf: string; daughterOf: string; fatherLabel: string; motherLabel: string };
    story: { title: string; subtitle: string };
    countdown: { title: string; subtitle: string; calendarTitle: string; calendarMarked: string; weekdays: string[]; untilEvent: string; done: string; doneSub: string; days: string; hours: string; minutes: string; seconds: string };
    timeline: { title: string; subtitle: string; draftBadge: string; pendingNote: string; generalNote: string; empty: string };
    hosts: Record<GuestGroup, string>;
    venue: { title: string; subtitle: string; directions: string; showMap: string; hideMap: string; copyAddress: string; copied: string; mapLoading: string; openInMaps: string };
    gallery: { title: string; subtitle: string; close: string; prev: string; next: string; swipeHint: string };
    video: { title: string; subtitle: string; play: string };
    rsvp: { title: string; subtitle: string; needLinkTitle: string; needLinkText: string; attending: string; declined: string; attendeeCount: string; note: string; notePlaceholder: string; submit: string; update: string; saving: string; success: string; successDeclined: string; error: string; alreadyResponded: string; lastUpdated: string; locked: string };
    guestbook: { title: string; subtitle: string; name: string; message: string; messagePlaceholder: string; submit: string; sending: string; success: string; empty: string; loading: string; loadError: string; showMore: string; pendingNote: string; tickerPause: string; tickerResume: string; viewAll: string; viewTicker: string };
    footer: { thanks: string; signature: string };
    share: { share: string; copied: string; text: string };
    calendar: { google: string; ics: string; title: string };
    music: { on: string; off: string };
    errors: { invalidInviteTitle: string; invalidInviteText: string; backHome: string; loadingInvite: string; loadFailed: string; retry: string; notFoundTitle: string; notFoundText: string };
  };
}
