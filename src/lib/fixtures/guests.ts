import type { Guest, WeddingEvent } from '../../types';

/** `maxAttendees` bỏ trống = dùng mặc định trong wedding.ts (rsvp.defaultMaxAttendees). */
export type DemoGuest = Omit<Guest, 'maxAttendees'> & { maxAttendees?: number };

/**
 * KHÁCH GIẢ LẬP DÙNG RIÊNG CHO KIỂM THỬ TỰ ĐỘNG (npm test) — không phải người thật và không được app nạp vào bản build.
 * Danh sách khách thật KHÔNG đặt ở đây (xem README: nhập khách bằng CSV + Supabase).
 *
 * Mỗi khách có một `token` ngẫu nhiên riêng → link: /invite/<token>
 * Mỗi khách chỉ được mời đến MỘT nhà:
 *   - nhà trai (Sân HHB, 20/12):  welcome-guests + ceremony
 *   - nhà gái (19/12):  bride-welcome (đón khách 8:00) + bride-party (tiệc 9:30)
 * Các id sự kiện (`invitedEventIds`) phải khớp với `events[].id` trong src/config/wedding.ts.
 */
export const demoGuests: DemoGuest[] = [
  {
    id: 'demo-001',
    token: 'g8Kp29xQ7dN4',
    displayName: 'Vợ chồng Phương – An',
    pronoun: 'hai bạn',
    guestGroup: 'both',
    invitedEventIds: ['welcome-guests', 'ceremony'],
    customMessage: 'Cảm ơn hai bạn đã luôn đồng hành cùng chúng mình suốt những năm qua.',
  },
  {
    id: 'demo-002',
    token: 'Vt3mR6bY1hLc',
    displayName: 'Anh Minh',
    pronoun: 'anh',
    salutation: 'Trân trọng kính mời',
    guestGroup: 'groom',
    invitedEventIds: ['welcome-guests', 'ceremony', 'bride-pickup'],
    maxAttendees: 1,
  },
  {
    id: 'demo-003',
    token: 'Zq5nW8cJ2eXa',
    displayName: 'Chị Hương cùng gia đình',
    pronoun: 'chị cùng gia đình',
    guestGroup: 'groom',
    invitedEventIds: ['welcome-guests', 'ceremony', 'engagement'],
  },
  {
    id: 'demo-004',
    token: 'Hd7sB4kM9uTf',
    displayName: 'Em Lan Anh',
    pronoun: 'em',
    displaySuffix: 'và người thương',
    salutation: 'Thân mời',
    guestGroup: 'bride',
    invitedEventIds: ['bride-welcome', 'bride-party'],
    customMessage: 'Hẹn gặp bạn ở ngày vui của Trang nhé!',
  },
  {
    id: 'demo-005',
    token: 'Pw2xC6gN5vRj',
    displayName: 'Cô chú Hải – Thảo',
    pronoun: 'cô chú',
    salutation: 'Kính mời',
    guestGroup: 'bride',
    invitedEventIds: ['bride-welcome', 'bride-party'],
  },
  {
    id: 'demo-006',
    token: 'Lk9yE3tA7oQz',
    displayName: 'Gia đình bác Thành',
    guestGroup: 'both', // bạn chung của hai nhà — lần này được mời tiệc bên nhà gái
    invitedEventIds: ['bride-welcome', 'bride-party'],
  },
];

/**
 * Bộ sự kiện dùng cho test: giống wedding.events nhưng ép lễ ăn hỏi và lễ đón dâu về trạng thái nháp,
 * để các test về "sự kiện nháp bị ẩn" không phụ thuộc việc chủ thiệp đã xác nhận hai sự kiện này hay chưa.
 */
export const plannedEvents = (events: WeddingEvent[]): WeddingEvent[] =>
  events.map((e) => (e.id === 'engagement' || e.id === 'bride-pickup' ? { ...e, status: 'draft' as const } : e));
