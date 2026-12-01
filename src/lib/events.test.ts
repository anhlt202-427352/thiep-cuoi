import { describe, expect, it } from 'vitest';
import { wedding } from '../config/wedding';
import { demoGuests as rawGuests, plannedEvents } from './fixtures/guests';
import type { Guest } from '../types';
import { visibleEvents } from './events';
import { venuesFor } from './venues';

const demoGuests: Guest[] = rawGuests.map((g) => ({ ...g, maxAttendees: g.maxAttendees ?? 10 }));
const byToken = (t: string) => demoGuests.find((g) => g.token === t)!;
const ids = (events: { id: string }[]) => events.map((e) => e.id);
const planned = plannedEvents(wedding.events);

describe('visibleEvents', () => {
  it('khách xem chung thấy toàn bộ sự kiện đã xác nhận của cả hai nhà, theo thứ tự thời gian', () => {
    expect(ids(visibleEvents(planned, null))).toEqual(['bride-welcome', 'bride-party', 'welcome-guests', 'ceremony']);
  });

  it('không bao giờ hiển thị sự kiện nháp cho khách', () => {
    for (const g of demoGuests) {
      expect(visibleEvents(planned, g).every((e) => e.status === 'confirmed')).toBe(true);
    }
  });

  it('mỗi khách chỉ thấy MỘT nhà: nhà trai → Sân HHB, nhà gái → tiệc nhà gái', () => {
    const groom = visibleEvents(planned, byToken('Vt3mR6bY1hLc'));
    expect(ids(groom)).toEqual(['welcome-guests', 'ceremony']);
    expect(venuesFor(groom, wedding).map((v) => v.venue.id)).toEqual(['groom-hhb']);

    const bride = visibleEvents(planned, byToken('Hd7sB4kM9uTf'));
    expect(ids(bride)).toEqual(['bride-welcome', 'bride-party']);
    expect(venuesFor(bride, wedding).map((v) => v.venue.id)).toEqual(['bride-home']);
  });

  it('khách nhóm "both" thấy đúng nhà mình được mời', () => {
    expect(ids(visibleEvents(planned, byToken('Lk9yE3tA7oQz')))).toEqual(['bride-welcome', 'bride-party']);
    expect(ids(visibleEvents(planned, byToken('g8Kp29xQ7dN4')))).toEqual(['welcome-guests', 'ceremony']);
  });

  it('khách nhà gái không thấy sự kiện nhà trai dù bị mời nhầm (lọc theo audience)', () => {
    const guest = { ...byToken('Hd7sB4kM9uTf'), invitedEventIds: ['bride-welcome', 'bride-party', 'ceremony'] };
    expect(ids(visibleEvents(planned, guest))).toEqual(['bride-welcome', 'bride-party']);
  });

  it('chế độ xem thử bản nháp chỉ hiện nháp mà khách được mời', () => {
    const groom = visibleEvents(planned, byToken('Vt3mR6bY1hLc'), true);
    expect(ids(groom)).toContain('bride-pickup');
    expect(ids(groom)).not.toContain('engagement');
  });

  it('bỏ qua sự kiện khách không được mời', () => {
    const guest = { ...byToken('g8Kp29xQ7dN4'), invitedEventIds: ['ceremony'] };
    expect(ids(visibleEvents(planned, guest))).toEqual(['ceremony']);
  });
});
