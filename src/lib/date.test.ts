import { describe, expect, it } from 'vitest';
import { wedding } from '../config/wedding';
import { formatLongDate, getCountdown, pickCountdownTarget, weddingInstant } from './date';

describe('countdown', () => {
  const target = weddingInstant(wedding);
  it('đích là 10:30 ngày 20/12/2026 giờ Việt Nam (03:30 UTC)', () => {
    expect(target.toISOString()).toBe('2026-12-20T03:30:00.000Z');
  });
  it('đếm ngược đúng', () => {
    const cd = getCountdown(target, new Date('2026-12-19T03:29:00.000Z'));
    expect(cd).toEqual({ done: false, days: 1, hours: 0, minutes: 1, seconds: 0 });
  });
  it('không âm sau ngày cưới', () => {
    for (const now of ['2026-12-20T03:30:00.000Z', '2026-12-21T00:00:00.000Z', '2030-01-01T00:00:00.000Z']) {
      expect(getCountdown(target, new Date(now))).toEqual({ done: true, days: 0, hours: 0, minutes: 0, seconds: 0 });
    }
  });
  it('định dạng ngày tiếng Việt', () => {
    expect(formatLongDate('2026-12-20', wedding)).toBe('Chủ Nhật, 20 tháng 12, 2026');
  });
  it('đếm ngược theo sự kiện sớm nhất chưa diễn ra của khách', () => {
    const bride = wedding.events.filter((e) => e.id === 'bride-welcome' || e.id === 'bride-party');
    const groom = wedding.events.filter((e) => e.id === 'welcome-guests' || e.id === 'ceremony');
    const now = new Date('2026-11-16T00:00:00Z');
    expect(pickCountdownTarget(bride, now, wedding).target.toISOString()).toBe('2026-12-19T01:00:00.000Z');
    expect(pickCountdownTarget(groom, now, wedding).event?.id).toBe('welcome-guests');
    // sau khi sự kiện đầu qua, chuyển sang sự kiện kế tiếp; qua hết thì là sự kiện cuối (done)
    const mid = new Date('2026-12-20T03:10:00Z');
    expect(pickCountdownTarget(groom, mid, wedding).event?.id).toBe('ceremony');
    expect(getCountdown(pickCountdownTarget(groom, new Date('2027-01-01T00:00:00Z'), wedding).target, new Date('2027-01-01T00:00:00Z')).done).toBe(true);
  });
});

describe('ngày hiển thị theo lịch từng khách', () => {
  const ev = (id: string) => wedding.events.filter((e) => e.id === id);
  it('một nhà → một ngày; trang chung → khoảng ngày; không sự kiện → ngày mặc định', async () => {
    const { eventDates, formatHeroDate, formatFooterDate } = await import('./date');
    expect(formatHeroDate(eventDates(ev('ceremony'), wedding), wedding)).toBe('Chủ Nhật · 20/12/2026');
    expect(formatHeroDate(eventDates(ev('bride-party'), wedding), wedding)).toBe('Thứ Bảy · 19/12/2026');
    const all = wedding.events.filter((e) => e.status === 'confirmed');
    expect(formatHeroDate(eventDates(all, wedding), wedding)).toBe('19 – 20/12/2026');
    expect(formatFooterDate(eventDates(all, wedding), wedding)).toBe('19 – 20 tháng 12, 2026');
    expect(formatFooterDate(eventDates(ev('bride-party'), wedding), wedding)).toBe('Thứ Bảy, 19 tháng 12, 2026');
    expect(eventDates([], wedding)).toEqual(['2026-12-20']);
  });
});
