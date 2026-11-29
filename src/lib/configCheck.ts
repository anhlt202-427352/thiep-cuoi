import type { WeddingConfig } from '../types';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Kiểm tra cấu hình cơ bản để báo lỗi dễ hiểu cho người không rành code. Trả về danh sách lỗi (rỗng = ổn). */
export function checkConfig(config: WeddingConfig): string[] {
  const problems: string[] = [];
  const { wedding } = config;

  if (!DATE_RE.test(wedding.date) || Number.isNaN(new Date(`${wedding.date}T00:00:00Z`).getTime())) {
    problems.push(`wedding.date "${wedding.date}" không hợp lệ — dùng dạng YYYY-MM-DD, ví dụ 2026-12-20.`);
  }
  for (const [key, value] of [['guestArrivalTime', wedding.guestArrivalTime], ['ceremonyTime', wedding.ceremonyTime]] as const) {
    if (!TIME_RE.test(value)) problems.push(`wedding.${key} "${value}" không hợp lệ — dùng dạng HH:mm, ví dụ 10:30.`);
  }
  if (!/^[+-]\d{2}:\d{2}$/.test(wedding.utcOffset)) problems.push('wedding.utcOffset phải có dạng +07:00.');

  const venueIds = new Set<string>();
  for (const v of config.venues) {
    if (venueIds.has(v.id)) problems.push(`Địa điểm bị trùng id "${v.id}".`);
    venueIds.add(v.id);
    if (!v.name || !v.address) problems.push(`Địa điểm "${v.id}" thiếu tên hoặc địa chỉ.`);
    if (v.coordinates && (Math.abs(v.coordinates.lat) > 90 || Math.abs(v.coordinates.lng) > 180)) {
      problems.push(`Địa điểm "${v.id}": toạ độ không hợp lệ (lat ±90, lng ±180, dạng độ thập phân).`);
    }
  }

  const ids = new Set<string>();
  for (const e of config.events) {
    if (ids.has(e.id)) problems.push(`Sự kiện bị trùng id "${e.id}".`);
    ids.add(e.id);
    if (!DATE_RE.test(e.date)) problems.push(`Sự kiện "${e.id}": ngày "${e.date}" không hợp lệ.`);
    if (!TIME_RE.test(e.time)) problems.push(`Sự kiện "${e.id}": giờ "${e.time}" không hợp lệ.`);
    if (e.venueId && !venueIds.has(e.venueId)) problems.push(`Sự kiện "${e.id}" dùng venueId "${e.venueId}" không có trong venues.`);
    if (e.status === 'confirmed' && !e.venueId) problems.push(`Sự kiện "${e.id}" đã "confirmed" nhưng chưa có venueId.`);
    if (e.status === 'confirmed' && e.time === '00:00') {
      problems.push(`Sự kiện "${e.id}" đã "confirmed" nhưng giờ vẫn là 00:00 — hãy điền giờ thật.`);
    }
  }
  for (const g of config.gallery) {
    if (!g.src || g.width <= 0 || g.height <= 0) problems.push(`Ảnh "${g.src}" thiếu src/width/height.`);
  }
  return problems;
}
