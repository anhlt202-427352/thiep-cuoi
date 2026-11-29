import type { Guest, RSVP, RSVPStatus } from '../types';

export type ValidationResult<T> = { ok: true; value: T } | { ok: false; error: string };

// eslint-disable-next-line no-control-regex -- cố ý loại bỏ ký tự điều khiển
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

/** Bỏ ký tự điều khiển, gom khoảng trắng thừa. React vẫn tự escape khi hiển thị. */
export function cleanText(input: string, multiline = false): string {
  const stripped = input.replace(CONTROL_CHARS, '').replace(/\r\n?/g, '\n');
  const collapsed = multiline
    ? stripped.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n')
    : stripped.replace(/\s+/g, ' ');
  return collapsed.trim();
}

export interface RsvpInput {
  status: RSVPStatus;
  attendeeCount: number;
  note?: string;
}

/** Quy tắc RSVP: declined ⇒ 0 người; attending ⇒ 1..maxAttendees. */
export function validateRsvp(
  guest: Pick<Guest, 'maxAttendees'>,
  input: RsvpInput,
  noteMaxLength: number,
): ValidationResult<Omit<RSVP, 'guestId' | 'updatedAt'>> {
  if (!['attending', 'declined'].includes(input.status)) {
    return { ok: false, error: 'Trạng thái phản hồi không hợp lệ.' };
  }
  const note = cleanText(input.note ?? '', true);
  if (note.length > noteMaxLength) {
    return { ok: false, error: `Ghi chú tối đa ${noteMaxLength} ký tự.` };
  }
  let attendeeCount = 0;
  if (input.status !== 'declined') {
    attendeeCount = Math.floor(Number(input.attendeeCount));
    if (!Number.isFinite(attendeeCount) || attendeeCount < 1) {
      return { ok: false, error: 'Vui lòng chọn số người tham dự (ít nhất 1).' };
    }
    if (attendeeCount > guest.maxAttendees) {
      return { ok: false, error: `Thiệp mời này tối đa ${guest.maxAttendees} người.` };
    }
  }
  return { ok: true, value: { status: input.status, attendeeCount, note: note || undefined } };
}

export interface WishInput {
  name: string;
  message: string;
  /** Ô ẩn dành cho bot – người thật không điền */
  website?: string;
}

export interface WishLimits {
  nameMaxLength: number;
  messageMinLength: number;
  messageMaxLength: number;
}

const URL_PATTERN = /(https?:\/\/|www\.)\S+/gi;

export function validateWish(input: WishInput, limits: WishLimits): ValidationResult<{ name: string; message: string }> {
  if (input.website && input.website.trim() !== '') {
    return { ok: false, error: 'Không gửi được lời chúc.' }; // nghi bot
  }
  const name = cleanText(input.name);
  const message = cleanText(input.message, true);
  if (name.length < 1) return { ok: false, error: 'Vui lòng nhập tên của bạn.' };
  if (name.length > limits.nameMaxLength) return { ok: false, error: `Tên tối đa ${limits.nameMaxLength} ký tự.` };
  if (message.length < limits.messageMinLength) {
    return { ok: false, error: `Lời chúc cần ít nhất ${limits.messageMinLength} ký tự.` };
  }
  if (message.length > limits.messageMaxLength) {
    return { ok: false, error: `Lời chúc tối đa ${limits.messageMaxLength} ký tự.` };
  }
  if ((message.match(URL_PATTERN) ?? []).length > 1 || /<\s*script/i.test(message)) {
    return { ok: false, error: 'Lời chúc không nên chứa đường link hoặc mã.' };
  }
  return { ok: true, value: { name, message } };
}
