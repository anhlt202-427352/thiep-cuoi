import type { Guest, WeddingConfig, WeddingEvent } from '../types';

/** Số người tối đa của một khách: giá trị riêng nếu có, không thì mặc định trong config. */
export function resolveMaxAttendees(maxAttendees: number | undefined, config: WeddingConfig): number {
  return maxAttendees !== undefined && Number.isInteger(maxAttendees) && maxAttendees >= 1 ? maxAttendees : config.rsvp.defaultMaxAttendees;
}

/**
 * Câu mời ở ảnh bìa, ưu tiên:
 *  1. `heroMessage` riêng của khách (cột hero_message);
 *  2. câu theo nhà: nếu mọi sự kiện khách được mời đều của nhà gái (hoặc nhà trai);
 *  3. câu mặc định.
 * Hỗ trợ {name} {salutation} {pronoun} {display_suffix} {groom} {bride}.
 */
export function heroMessage(guest: Guest | null, events: WeddingEvent[], config: WeddingConfig): string {
  const t = config.texts;
  const audiences = new Set(events.map((e) => e.audience));
  let template = t.hero.invitation;
  if (guest?.heroMessage?.trim()) {
    template = guest.heroMessage.trim();
  } else if (guest && audiences.size === 1) {
    const only = [...audiences][0];
    if (only === 'groom' || only === 'bride') template = t.hero.invitationByHouse[only];
  }
  return fillTemplate(template, guest, config);
}

/**
 * Điền {name} {salutation} {pronoun} {display_suffix} {groom} {bride} vào một câu mẫu theo khách.
 * Khách không có display_suffix thì mã này biến mất và khoảng trắng thừa được dọn gọn.
 */
export function fillTemplate(template: string, guest: Guest | null, config: WeddingConfig): string {
  const t = config.texts;
  return template
    .replaceAll('{name}', guest?.displayName ?? t.invitation.generalGuestName)
    .replaceAll('{salutation}', guest?.salutation ?? t.invitation.defaultSalutation)
    .replaceAll('{pronoun}', guest?.pronoun ?? t.invitation.defaultPronoun)
    .replaceAll('{display_suffix}', guest?.displaySuffix?.trim() ?? '')
    .replaceAll('{groom}', config.couple.groom.displayName)
    .replaceAll('{bride}', config.couple.bride.displayName)
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/ +([,.!?;:])/g, '$1')
    .trim();
}
