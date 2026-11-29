import type { Guest, GuestGroup, WeddingEvent } from '../types';

function audienceMatches(audience: GuestGroup, group: GuestGroup): boolean {
  return audience === 'both' || group === 'both' || audience === group;
}

/**
 * Trả về các sự kiện khách được phép nhìn thấy:
 *  - chỉ sự kiện "confirmed" (trừ khi `includeDrafts`, hiện không trang nào bật);
 *  - khách có link: sự kiện phải nằm trong `invitedEventIds` và đúng nhóm mời;
 *  - khách xem chung (không link): toàn bộ sự kiện đã xác nhận của cả hai nhà (trang sẽ nhắc
 *    khách mở link riêng để xem đúng lịch của mình).
 */
export function visibleEvents(events: WeddingEvent[], guest: Guest | null, includeDrafts = false): WeddingEvent[] {
  return events
    .filter((e) => includeDrafts || e.status === 'confirmed')
    .filter((e) => {
      if (!guest) return true;
      return guest.invitedEventIds.includes(e.id) && audienceMatches(e.audience, guest.guestGroup);
    })
    .sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`));
}

/** Có sự kiện nháp nào dành cho khách này không (để hiện dòng "đang hoàn tất"). */
export function hasPendingEvents(events: WeddingEvent[], guest: Guest | null): boolean {
  return events.some((e) => {
    if (e.status !== 'draft') return false;
    if (!guest) return true;
    return guest.invitedEventIds.includes(e.id) && audienceMatches(e.audience, guest.guestGroup);
  });
}

export function groupByDate(events: WeddingEvent[]): Array<{ date: string; items: WeddingEvent[] }> {
  const map = new Map<string, WeddingEvent[]>();
  for (const e of events) map.set(e.date, [...(map.get(e.date) ?? []), e]);
  return [...map.entries()].map(([date, items]) => ({ date, items }));
}
