import type { WeddingConfig, WeddingEvent } from '../types';

/** Tạo thời điểm (Date) từ ngày + giờ theo múi giờ cấu hình (mặc định +07:00 – Việt Nam). */
export function toInstant(date: string, time: string, utcOffset: string): Date {
  return new Date(`${date}T${time}:00${utcOffset}`);
}

export function weddingInstant(config: WeddingConfig): Date {
  return toInstant(config.wedding.date, config.wedding.ceremonyTime, config.wedding.utcOffset);
}

/**
 * Chọn sự kiện để đếm ngược: sự kiện đầu tiên chưa diễn ra trong danh sách khách được thấy;
 * nếu tất cả đã qua thì trả về sự kiện cuối cùng (đếm ngược sẽ hiện "Ngày vui đã diễn ra").
 * Không có sự kiện nào → đếm tới ngày cưới mặc định trong config.
 */
export function pickCountdownTarget(events: WeddingEvent[], now: Date, config: WeddingConfig): { target: Date; event: WeddingEvent | null } {
  const sorted = [...events].sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`));
  if (sorted.length === 0) return { target: weddingInstant(config), event: null };
  const upcoming = sorted.find((e) => toInstant(e.date, e.time, config.wedding.utcOffset).getTime() > now.getTime());
  const event = upcoming ?? sorted[sorted.length - 1];
  return { target: toInstant(event.date, event.time, config.wedding.utcOffset), event };
}

export interface Countdown {
  done: boolean;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

/** Đếm ngược tới `target`. Không bao giờ trả về số âm: sau thời điểm đó `done = true`. */
export function getCountdown(target: Date, now: Date): Countdown {
  const diff = target.getTime() - now.getTime();
  if (!Number.isFinite(diff) || diff <= 0) {
    return { done: true, days: 0, hours: 0, minutes: 0, seconds: 0 };
  }
  const totalSeconds = Math.floor(diff / 1000);
  return {
    done: false,
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
  };
}

/** "Chủ Nhật, 20 tháng 12, 2026" theo múi giờ cấu hình. */
export function formatLongDate(date: string, config: WeddingConfig): string {
  const instant = toInstant(date, '12:00', config.wedding.utcOffset);
  const parts = new Intl.DateTimeFormat('vi-VN', {
    timeZone: config.wedding.timezone,
    weekday: 'long',
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
  }).formatToParts(instant);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  const weekday = get('weekday');
  return `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)}, ${get('day')} tháng ${get('month')}, ${get('year')}`;
}

/** "20/12/2026" */
export function formatShortDate(date: string): string {
  const [y, m, d] = date.split('-');
  return `${d}/${m}/${y}`;
}

export function formatWeekday(date: string, config: WeddingConfig): string {
  return formatLongDate(date, config).split(',')[0];
}

/** Các ngày (không trùng, đã sắp xếp) của danh sách sự kiện; rỗng thì dùng ngày cưới mặc định. */
export function eventDates(events: WeddingEvent[], config: WeddingConfig): string[] {
  const dates = [...new Set(events.filter((e) => e.status === 'confirmed').map((e) => e.date))].sort();
  return dates.length > 0 ? dates : [config.wedding.date];
}

function splitDate(date: string): { y: string; m: string; d: string } {
  const [y, m, d] = date.split('-');
  return { y, m, d };
}

/**
 * Dòng ngày ở ảnh bìa theo lịch của khách:
 * một ngày → "Chủ Nhật · 20/12/2026"; nhiều ngày cùng tháng → "19 – 20/12/2026".
 */
export function formatHeroDate(dates: string[], config: WeddingConfig): string {
  if (dates.length === 1) return `${formatWeekday(dates[0], config)} · ${formatShortDate(dates[0])}`;
  const first = splitDate(dates[0]);
  const last = splitDate(dates[dates.length - 1]);
  if (first.y === last.y && first.m === last.m) return `${first.d} – ${last.d}/${last.m}/${last.y}`;
  return `${formatShortDate(dates[0])} – ${formatShortDate(dates[dates.length - 1])}`;
}

/** Dòng ngày ở chân trang: "Chủ Nhật, 20 tháng 12, 2026" hoặc "19 – 20 tháng 12, 2026". */
export function formatFooterDate(dates: string[], config: WeddingConfig): string {
  if (dates.length === 1) return formatLongDate(dates[0], config);
  const first = splitDate(dates[0]);
  const last = splitDate(dates[dates.length - 1]);
  if (first.y === last.y && first.m === last.m) return `${first.d} – ${last.d} tháng ${Number(last.m)}, ${last.y}`;
  return `${formatShortDate(dates[0])} – ${formatShortDate(dates[dates.length - 1])}`;
}

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}
