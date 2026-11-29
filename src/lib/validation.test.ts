import { describe, expect, it } from 'vitest';
import { cleanText, validateRsvp, validateWish } from './validation';

const guest = { maxAttendees: 3 };

describe('validateRsvp', () => {
  it('declined luôn có 0 người', () => {
    const r = validateRsvp(guest, { status: 'declined', attendeeCount: 5 }, 300);
    expect(r).toEqual({ ok: true, value: { status: 'declined', attendeeCount: 0, note: undefined } });
  });
  it('attending hợp lệ trong 1..max', () => {
    expect(validateRsvp(guest, { status: 'attending', attendeeCount: 3 }, 300).ok).toBe(true);
  });
  it('từ chối vượt maxAttendees hoặc 0 người khi tham dự', () => {
    expect(validateRsvp(guest, { status: 'attending', attendeeCount: 4 }, 300).ok).toBe(false);
    expect(validateRsvp(guest, { status: 'attending', attendeeCount: 0 }, 300).ok).toBe(false);
    expect(validateRsvp(guest, { status: 'attending', attendeeCount: Number.NaN }, 300).ok).toBe(false);
  });
  it('từ chối trạng thái lạ và ghi chú quá dài', () => {
    // @ts-expect-error cố ý truyền giá trị sai
    expect(validateRsvp(guest, { status: 'hack', attendeeCount: 1 }, 300).ok).toBe(false);
    // @ts-expect-error trạng thái "chưa chắc" đã bị bỏ
    expect(validateRsvp(guest, { status: 'maybe', attendeeCount: 1 }, 300).ok).toBe(false);
    expect(validateRsvp(guest, { status: 'attending', attendeeCount: 1, note: 'x'.repeat(301) }, 300).ok).toBe(false);
  });
});

describe('validateWish', () => {
  const limits = { nameMaxLength: 60, messageMinLength: 3, messageMaxLength: 500 };
  it('chấp nhận lời chúc hợp lệ và làm sạch khoảng trắng', () => {
    const r = validateWish({ name: '  Lan   Anh ', message: 'Chúc mừng hạnh phúc!' }, limits);
    expect(r).toEqual({ ok: true, value: { name: 'Lan Anh', message: 'Chúc mừng hạnh phúc!' } });
  });
  it('chặn bot (ô ẩn có nội dung), quá ngắn/dài, nhiều link', () => {
    expect(validateWish({ name: 'A', message: 'Chúc mừng', website: 'spam.com' }, limits).ok).toBe(false);
    expect(validateWish({ name: 'A', message: 'ab' }, limits).ok).toBe(false);
    expect(validateWish({ name: 'A', message: 'x'.repeat(501) }, limits).ok).toBe(false);
    expect(validateWish({ name: '', message: 'Chúc mừng' }, limits).ok).toBe(false);
    expect(validateWish({ name: 'A', message: 'http://a.com http://b.com' }, limits).ok).toBe(false);
  });
  it('giữ nguyên thẻ HTML như văn bản thường (React sẽ tự escape khi hiển thị)', () => {
    expect(cleanText('<b>hi</b>\u0000')).toBe('<b>hi</b>');
  });
});
