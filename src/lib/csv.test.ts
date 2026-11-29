import { describe, expect, it } from 'vitest';
import { parseCsv, parseGuestCsv, toCsv } from './csv';
import { generateToken, isPlausibleToken } from './token';

const HEADER = 'guest_id,display_name,salutation,guest_group,invited_event_ids,max_attendees,custom_message,display_suffix,pronoun';

describe('csv', () => {
  it('đọc ô có dấu phẩy, ngoặc kép, xuống dòng và BOM', () => {
    const rows = parseCsv('﻿a,b\r\n"x, y","he said ""hi"""\r\n"l1\nl2",z');
    expect(rows).toEqual([['a', 'b'], ['x, y', 'he said "hi"'], ['l1\nl2', 'z']]);
  });
  it('ghi rồi đọc lại giữ nguyên tiếng Việt và ký tự – / &', () => {
    const data = [['Vợ chồng Phương – An', 'A/B & C, "D"']];
    expect(parseCsv(toCsv(data))).toEqual(data);
    expect(toCsv(data).startsWith('﻿')).toBe(true);
  });
});

describe('parseGuestCsv', () => {
  it('nhập khách hợp lệ', () => {
    const text = `${HEADER}\nG1,"Vợ chồng Phương – An",,both,welcome-guests|ceremony,2,"Cảm ơn, hai bạn",và người thương\nG2,Anh Minh,Thân mời,groom,ceremony,1,`;
    const r = parseGuestCsv(text, ['welcome-guests', 'ceremony']);
    expect(r.errors).toEqual([]);
    expect(r.guests).toHaveLength(2);
    expect(r.guests[0]).toMatchObject({ id: 'G1', displayName: 'Vợ chồng Phương – An', guestGroup: 'both', maxAttendees: 2, customMessage: 'Cảm ơn, hai bạn', displaySuffix: 'và người thương' });
    expect(r.guests[1].salutation).toBe('Thân mời');
  });
  it('báo lỗi trùng id, nhóm sai, số người sai, sự kiện lạ — kèm số dòng', () => {
    const text = `${HEADER}\nG1,A,,both,ceremony,2,\nG1,B,,both,ceremony,2,\nG3,C,,khac,ceremony,2,\nG4,D,,bride,ceremony,0,\nG5,E,,bride,nope,1,`;
    const r = parseGuestCsv(text, ['ceremony']);
    expect(r.guests.map((g) => g.id)).toEqual(['G1']);
    expect(r.errors).toHaveLength(4);
    expect(r.errors[0]).toContain('Dòng 3');
    expect(r.errors[0]).toContain('trùng');
  });
  it('báo lỗi khi display_suffix quá dài', () => {
    const r = parseGuestCsv(`${HEADER}\nG1,A,,both,ceremony,2,,${'x'.repeat(61)}`);
    expect(r.guests).toEqual([]);
    expect(r.errors[0]).toContain('display_suffix');
  });
  it('báo lỗi khi thiếu cột bắt buộc', () => {
    expect(parseGuestCsv('guest_id,display_name\nG1,A').errors[0]).toContain('Thiếu cột');
  });
});

describe('token', () => {
  it('sinh token 12 ký tự, khác nhau, đúng định dạng', () => {
    const tokens = new Set(Array.from({ length: 200 }, () => generateToken()));
    expect(tokens.size).toBe(200);
    for (const t of tokens) {
      expect(t).toHaveLength(12);
      expect(isPlausibleToken(t)).toBe(true);
    }
  });
  it('từ chối token có ký tự lạ hoặc quá ngắn', () => {
    expect(isPlausibleToken('<script>')).toBe(false);
    expect(isPlausibleToken('abc')).toBe(false);
  });
});
