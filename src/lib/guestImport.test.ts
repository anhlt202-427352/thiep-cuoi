import { describe, expect, it } from 'vitest';
import { wedding } from '../config/wedding';
import type { AdminGuest } from './guestAdmin';
import { defaultSelection, detectDelimiter, planGuestImport, sampleCsv } from './guestImport';
import type { WeddingEvent } from '../types';

const ev = (id: string, audience: WeddingEvent['audience']): WeddingEvent =>
  ({ id, title: id, date: '2026-12-20', time: '10:00', venueId: 'v', audience, status: 'confirmed' }) as WeddingEvent;
const events = [ev('welcome-guests', 'groom'), ev('ceremony', 'groom'), ev('bride-party', 'bride')];

const existing: AdminGuest[] = [
  { id: 'kh-001', token: 't1', displayName: 'Anh Quang', guestGroup: 'groom', maxAttendees: 1, invitedInPerson: false, onlineSent: false, createdAt: '', eventIds: ['ceremony'], rsvp: null },
];

const HEADER = 'guest_id,display_name,salutation,guest_group,invited_event_ids,max_attendees,custom_message,hero_message,display_suffix,pronoun';
const plan = (csv: string) => planGuestImport(csv, events, existing, wedding);

describe('planGuestImport', () => {
  it('đọc đúng schema CSV cũ và thêm khách mới', () => {
    const p = plan(`${HEADER}\nkh-002,Chị Lan,Kính mời,bride,bride-party,,,,cùng gia đình,chị`);
    expect(p.rows).toHaveLength(1);
    expect(p.rows[0]).toMatchObject({ status: 'ok', id: 'kh-002', line: 2 });
    expect(p.rows[0].form).toMatchObject({ displayName: 'Chị Lan', pronoun: 'chị', displaySuffix: 'cùng gia đình', eventIds: ['bride-party'] });
    expect(p.rows[0].form.maxAttendees).toBe(String(wedding.rsvp.defaultMaxAttendees));
  });
  it('guest_id đã có thì bỏ qua, không ghi đè', () => {
    const p = plan(`${HEADER}\nkh-001,Anh Quang Khác,,groom,ceremony,,,,,anh`);
    expect(p.rows[0].status).toBe('id-exists');
    expect(defaultSelection(p.rows).size).toBe(0);
  });
  it('trùng tên (không phân biệt dấu/hoa thường) thì cảnh báo và mặc định không chọn', () => {
    const p = plan(`${HEADER}\n,anh quang,,groom,ceremony,,,,,anh\n,Cô Lan,,bride,bride-party,,,,,cô\n,co lan,,bride,bride-party,,,,,cô`);
    expect(p.rows.map((r) => r.status)).toEqual(['duplicate-name', 'ok', 'duplicate-name']);
    expect([...defaultSelection(p.rows)]).toEqual([3]);
  });
  it('cột internal_name phân biệt hai khách trùng tên hiển thị; trùng cả tên nội bộ thì mới cảnh báo', () => {
    const withInternal: AdminGuest[] = [{ ...existing[0], internalName: 'Nguyễn Văn Quang' }];
    const csv = `display_name,guest_group,invited_event_ids,internal_name\nAnh Quang,groom,ceremony,Lê Quang Huy\nAnh Quang,groom,ceremony,nguyen van quang\nAnh Quang,groom,ceremony,Lê Quang Huy`;
    const p = planGuestImport(csv, events, withInternal, wedding);
    expect(p.rows.map((r) => r.status)).toEqual(['ok', 'duplicate-name', 'duplicate-name']);
    expect(p.rows[1].messages.join()).toContain('Nguyễn Văn Quang');
  });
  it('khách cũ có tên nội bộ, dòng mới chỉ có tên hiển thị trùng thì không coi là trùng', () => {
    const withInternal: AdminGuest[] = [{ ...existing[0], internalName: 'Nguyễn Văn Quang' }];
    const p = planGuestImport('display_name,guest_group,invited_event_ids\nAnh Quang,groom,ceremony', events, withInternal, wedding);
    expect(p.rows[0].status).toBe('ok');
  });
  it('file mẫu có cột internal_name và đọc lại được', () => {
    expect(sampleCsv(wedding.events)).toContain('internal_name');
    const p = planGuestImport(sampleCsv(wedding.events), wedding.events, [], wedding);
    expect(p.rows[0].form.internalName).toContain('Nguyễn Văn Quang');
  });
  it('báo lỗi từng dòng: nhóm sai, sự kiện lạ, guest_id lỗi/trùng, số người sai', () => {
    const p = plan(`${HEADER}\nkh-9,A,,xyz,ceremony,,,,,\nkh-8,B,,groom,khong-co,,,,,\nkh 7,C,,groom,ceremony,,,,,\nkh-6,D,,groom,ceremony,99,,,,\nkh-5,E,,groom,ceremony,,,,,\nkh-5,F,,groom,ceremony,,,,,\n,,,groom,ceremony,,,,,`);
    expect(p.rows.map((r) => r.status)).toEqual(['error', 'error', 'error', 'error', 'ok', 'error', 'error']);
    expect(p.rows[0].messages.join()).toContain('guest_group');
    expect(p.rows[1].messages.join()).toContain('khong-co');
  });
  it('guest_id và invited_event_ids để trống: dùng sự kiện mặc định của nhà đó', () => {
    const p = plan(`display_name,guest_group\nBác Hùng,groom\nCô Hoa,bride`);
    expect(p.rows[0].id).toBe('');
    expect(p.rows[0].status).toBe('ok');
    expect(p.rows[0].form.eventIds).toEqual(['ceremony']);
    expect(p.rows[1].form.eventIds).toEqual(['bride-party']);
  });
  it('nhóm both để trống sự kiện: mời mọi sự kiện của cả hai nhà', () => {
    const p = plan(`display_name,guest_group\nCô Dì Chú,both`);
    expect([...p.rows[0].form.eventIds].sort()).toEqual(['bride-party', 'ceremony', 'welcome-guests']);
  });
  it('mời sự kiện của cả hai nhà thì tự xếp nhóm both', () => {
    const p = plan(`display_name,guest_group,invited_event_ids\nBạn Y,groom,ceremony|bride-party`);
    expect(p.rows[0].status).toBe('ok');
    expect(p.rows[0].form.guestGroup).toBe('both');
    expect(p.rows[0].messages.join()).toContain('Cả hai nhà');
  });
  it('chấp nhận nhóm viết tiếng Việt', () => {
    const p = plan(`display_name,guest_group,invited_event_ids\nA,Nhà trai,ceremony\nB,nhà gái,bride-party\nC,Cả hai nhà,ceremony`);
    expect(p.rows.map((r) => r.form.guestGroup)).toEqual(['groom', 'bride', 'both']);
  });
  it('đọc được CSV phân cách bằng dấu chấm phẩy (Excel tiếng Việt) và ô có dấu phẩy trong ngoặc kép', () => {
    expect(detectDelimiter('a;b;c\n1;2;3')).toBe(';');
    const p = plan('display_name;guest_group;invited_event_ids;custom_message\nAnh Nam;groom;ceremony;"Hẹn gặp; nhé"');
    expect(p.rows[0].status).toBe('ok');
    expect(p.rows[0].form.customMessage).toBe('Hẹn gặp; nhé');
  });
  it('lỗi chung: file trống, thiếu cột, chỉ có tiêu đề, quá nhiều dòng', () => {
    expect(plan('').fatal).toBeTruthy();
    expect(plan('ten,nhom\nA,groom').fatal).toContain('display_name');
    expect(plan(HEADER).fatal).toContain('chưa có khách');
    const many = 'display_name,guest_group\n' + Array.from({ length: 501 }, (_, i) => `K${i},groom`).join('\n');
    expect(plan(many).fatal).toContain('500');
  });
  it('file mẫu đọc lại được và hợp lệ', () => {
    const p = planGuestImport(sampleCsv(wedding.events), wedding.events, [], wedding);
    expect(p.fatal).toBeUndefined();
    expect(p.rows.map((r) => r.status)).toEqual(['ok', 'ok']);
  });
});
