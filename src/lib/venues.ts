import type { Guest, Venue, WeddingConfig, WeddingEvent } from '../types';

export function venueOf(event: WeddingEvent, config: WeddingConfig): Venue | undefined {
  return event.venueId ? config.venues.find((v) => v.id === event.venueId) : undefined;
}

export interface VenueWithEvents {
  venue: Venue;
  events: WeddingEvent[];
}

/** Gom các sự kiện (khách được thấy) theo địa điểm, giữ thứ tự thời gian. Sự kiện chưa có địa điểm bị bỏ qua. */
export function venuesFor(events: WeddingEvent[], config: WeddingConfig): VenueWithEvents[] {
  const map = new Map<string, VenueWithEvents>();
  for (const e of events) {
    const venue = venueOf(e, config);
    if (!venue) continue;
    const entry = map.get(venue.id) ?? { venue, events: [] };
    entry.events.push(e);
    map.set(venue.id, entry);
  }
  return [...map.values()];
}

/** Thứ tự tên/gia đình: khách nhà gái thấy cô dâu và nhà gái trước, còn lại chú rể trước. */
export function brideFirst(guest: Guest | null): boolean {
  return guest?.guestGroup === 'bride';
}
