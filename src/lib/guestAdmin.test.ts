import { describe, expect, it } from 'vitest';
import { wedding } from '../config/wedding';
import type { WeddingEvent } from '../types';
import {
  DEFAULT_FILTERS,
  DEFAULT_TEMPLATE,
  selfPronoun,
  eventsForGroup,
  groupForEvents,
  defaultEventIdsForGroup,
  buildMessage,
  computeStats,
  defaultEventIds,
  emptyForm,
  eventsForHouse,
  filterGuests,
  findDuplicates,
  formToFields,
  guestEventDate,
  houseForGroup,
  houseOfGuest,
  invitationUrl,
  isLocalBaseUrl,
  matchesSearch,
  newGuestId,
  normalizeText,
  renderTemplate,
  resolveBaseUrl,
  sortGuests,
  templateProblems,
  validateGuestForm,
  type AdminGuest,
} from './guestAdmin';

const make = (over: Partial<AdminGuest> = {}): AdminGuest => ({
  id: 'kh-1',
  token: 'tokenABC1234',
  displayName: 'Anh Minh',
  guestGroup: 'groom',
  maxAttendees: 2,
  invitedInPerson: false,
  onlineSent: false,
  createdAt: '2026-12-01T00:00:00Z',
  eventIds: ['welcome-guests', 'ceremony'],
  rsvp: null,
  ...over,
});

// Bộ sự kiện cố định cho test (không phụ thuộc nội dung wedding.ts đang chỉnh)
const ev = (id: string, date: string, time: string, audience: WeddingEvent['audience'], status: WeddingEvent['status'] = 'confirmed'): WeddingEvent =>
  ({ id, title: id, description: '', date, time, venueId: 'v', audience, status });
const events: WeddingEvent[] = [
  ev('welcome-guests', '2026-12-20', '10:00', 'groom'),
  ev('ceremony', '2026-12-20', '10:30', 'groom'),
  ev('bride-welcome', '2026-12-19', '08:00', 'bride'),
  ev('bride-party', '2026-12-19', '09:30', 'bride'),
  ev('engagement', '2026-12-18', '08:00', 'both', 'draft'),
];
const ctx = { baseUrl: 'https://thiep.example.vn', events };

describe('tìm kiếm không phân biệt dấu và hoa thường', () => {
  it('chuẩn hoá tiếng Việt', () => {
    expect(normalizeText('  Đặng  Thị Hương ')).toBe('dang thi huong');
    expect(normalizeText('ĐỖ Thị Hiền')).toBe('do thi hien');
  });
  it('gõ không dấu vẫn tìm ra tên có dấu và ngược lại', () => {
    const g = make({ displayName: 'Chị Hương cùng gia đình' });
    expect(matchesSearch(g, 'huong')).toBe(true);
    expect(matchesSearch(g, 'HƯƠNG')).toBe(true);
    expect(matchesSearch(g, 'gia dinh')).toBe(true);
    expect(matchesSearch(g, 'lan')).toBe(false);
    expect(matchesSearch(g, '')).toBe(true);
  });
  it('tìm cả theo tên nội bộ và ghi chú, nhiều từ phải khớp hết', () => {
    const g = make({ displayName: 'Anh Minh', internalName: 'Nguyễn Văn Minh', notes: 'Đồng nghiệp công ty' });
    expect(matchesSearch(g, 'nguyen van')).toBe(true);
    expect(matchesSearch(g, 'dong nghiep')).toBe(true);
    expect(matchesSearch(g, 'minh dong')).toBe(true);
    expect(matchesSearch(g, 'minh xyz')).toBe(false);
  });
});

describe('phát hiện khách có thể bị trùng', () => {
  const list = [make({ id: 'a', displayName: 'Anh Minh' }), make({ id: 'b', displayName: 'Chị Lan', internalName: 'Nguyễn Thị Lan' })];
  it('so khớp sau khi bỏ dấu, hoa thường', () => {
    expect(findDuplicates(['anh MINH'], list).map((g) => g.id)).toEqual(['a']);
    expect(findDuplicates(['nguyen thi lan'], list).map((g) => g.id)).toEqual(['b']);
    expect(findDuplicates(['Anh Hùng'], list)).toEqual([]);
    expect(findDuplicates(['', undefined], list)).toEqual([]);
  });
  it('khi sửa thì không tự báo trùng với chính mình', () => {
    expect(findDuplicates(['Anh Minh'], list, 'a')).toEqual([]);
  });
});

describe('lọc, sắp xếp, thống kê', () => {
  const guests = [
    make({ id: '1', displayName: 'Bác Thành', guestGroup: 'both', onlineSent: true, createdAt: '2026-12-01T00:00:00Z' }),
    make({ id: '2', displayName: 'Anh Minh', invitedInPerson: true, createdAt: '2026-12-02T00:00:00Z' }),
    make({ id: '3', displayName: 'Em Lan', guestGroup: 'bride', onlineSent: true, invitedInPerson: true, createdAt: '2026-12-03T00:00:00Z', rsvp: { status: 'attending', attendeeCount: 3, updatedAt: 'x' } }),
    make({ id: '4', displayName: 'Cô Hải', guestGroup: 'bride', createdAt: '2026-12-04T00:00:00Z', rsvp: { status: 'declined', attendeeCount: 0, updatedAt: 'x' } }),
  ];
  const ids = (l: AdminGuest[]) => l.map((g) => g.id);

  it('lọc theo nhóm, trạng thái mời/gửi và RSVP', () => {
    expect(ids(filterGuests(guests, { ...DEFAULT_FILTERS, group: 'bride' }))).toEqual(['3', '4']);
    expect(ids(filterGuests(guests, { ...DEFAULT_FILTERS, sent: 'no' }))).toEqual(['2', '4']);
    expect(ids(filterGuests(guests, { ...DEFAULT_FILTERS, invited: 'yes' }))).toEqual(['2', '3']);
    expect(ids(filterGuests(guests, { ...DEFAULT_FILTERS, rsvp: 'pending' }))).toEqual(['1', '2']);
    expect(ids(filterGuests(guests, { ...DEFAULT_FILTERS, rsvp: 'attending', query: 'lan' }))).toEqual(['3']);
  });
  it('sắp xếp theo tên (tiếng Việt), ngày thêm, chưa gửi trước', () => {
    expect(ids(sortGuests(guests, 'name-asc'))).toEqual(['2', '1', '4', '3']);
    expect(ids(sortGuests(guests, 'name-desc'))).toEqual(['3', '4', '1', '2']);
    expect(ids(sortGuests(guests, 'newest'))).toEqual(['4', '3', '2', '1']);
    expect(ids(sortGuests(guests, 'oldest'))).toEqual(['1', '2', '3', '4']);
    expect(ids(sortGuests(guests, 'unsent-first'))).toEqual(['2', '4', '1', '3']);
  });
  it('không làm thay đổi mảng gốc khi sắp xếp', () => {
    const before = ids(guests);
    sortGuests(guests, 'name-asc');
    expect(ids(guests)).toEqual(before);
  });
  it('thống kê tiến độ', () => {
    const s = computeStats(guests);
    expect(s).toMatchObject({ total: 4, onlineSent: 2, invitedInPerson: 2, unsent: 2, sentPercent: 50, invitedPercent: 50 });
    expect(s).toMatchObject({ attending: 1, declined: 1, pending: 2, attendees: 3 });
    expect(computeStats([])).toMatchObject({ total: 0, sentPercent: 0, pending: 0 });
  });
});

describe('mẫu tin nhắn', () => {
  it('thay đủ các biến, kể cả có khoảng trắng trong ngoặc', () => {
    const out = renderTemplate('{{guest_name}} | {{ guest_display_name }} | {{invitation_url}}', {
      guest_name: 'A',
      guest_display_name: 'B',
      invitation_url: 'https://x/invite/t',
    });
    expect(out).toBe('A | B | https://x/invite/t');
  });
  it('biến lạ được giữ nguyên để dễ nhìn ra lỗi', () => {
    expect(renderTemplate('Chào {{ten_la}}', { guest_name: 'A' })).toBe('Chào {{ten_la}}');
  });
  it('tin nhắn mặc định theo mẫu {salutation} {pronoun} {display_suffix} và kèm đúng link cá nhân', () => {
    const g = make({ salutation: 'Kính mời', pronoun: 'anh', displaySuffix: 'cùng gia đình' });
    expect(buildMessage(g, DEFAULT_TEMPLATE, ctx)).toBe(
      'Kính mời anh cùng gia đình đến chung vui cùng Trang và Tuấn Anh nhé!\nhttps://thiep.example.vn/invite/tokenABC1234',
    );
  });
  it('khách không có display_suffix: không để lại khoảng trắng thừa; thiếu xưng hô thì dùng mặc định', () => {
    const msg = buildMessage(make({ salutation: undefined, pronoun: 'chị', displaySuffix: undefined }), DEFAULT_TEMPLATE, { ...ctx, defaultSalutation: 'Trân trọng kính mời' });
    expect(msg.split('\n')[0]).toBe('Trân trọng kính mời chị đến chung vui cùng Trang và Tuấn Anh nhé!');
    expect(buildMessage(make({ pronoun: undefined, salutation: undefined }), '{pronoun}, {salutation}!', ctx)).toBe('bạn, Trân trọng kính mời!');
  });
  it('hỗ trợ cả {{salutation}} (hai ngoặc) và vẫn dùng được {{guest_display_name}}, {{event_date}}', () => {
    const g = make({ salutation: 'Kính mời', pronoun: 'anh' });
    expect(buildMessage(g, '{{salutation}} {{pronoun}} {{guest_display_name}} ngày {{event_date}}', ctx)).toBe('Kính mời anh Anh Minh ngày 20/12');
  });
  it('mẫu riêng của khách được ưu tiên; guest_name dùng tên nội bộ nếu có', () => {
    const g = make({ inviteMessage: 'Chào {{guest_name}}, xem thiệp: {{invitation_url}}', internalName: 'Minh Nguyễn' });
    expect(buildMessage(g, DEFAULT_TEMPLATE, ctx)).toBe('Chào Minh Nguyễn, xem thiệp: https://thiep.example.vn/invite/tokenABC1234');
  });
  it('tự suy ra cách xưng: gọi anh/chị thì xưng em, gọi em thì xưng anh, gọi cô/chú/bác thì xưng cháu', () => {
    expect(selfPronoun('anh')).toBe('em');
    expect(selfPronoun('Chị cùng gia đình')).toBe('em');
    expect(selfPronoun('em')).toBe('anh');
    expect(selfPronoun('em', 'chị')).toBe('chị');
    expect(selfPronoun('Bác')).toBe('cháu');
    expect(selfPronoun('cô chú')).toBe('cháu');
    expect(selfPronoun('dì')).toBe('cháu');
    expect(selfPronoun('bạn')).toBe('mình');
    expect(selfPronoun('lạ hoắc')).toBe('em');
    expect(selfPronoun(undefined)).toBe('mình');
  });
  it('{{Self}} / {{self}} / {self} trong mẫu tin nhắn', () => {
    const tpl = '{{Self}} gửi {{pronoun}} thiệp nhé. {{self}} mong {pronoun} đến. {Self}!';
    expect(buildMessage(make({ pronoun: 'chị' }), tpl, ctx)).toBe('Em gửi chị thiệp nhé. em mong chị đến. Em!');
    expect(buildMessage(make({ pronoun: 'em' }), tpl, ctx)).toBe('Anh gửi em thiệp nhé. anh mong em đến. Anh!');
    expect(buildMessage(make({ pronoun: 'bác' }), '{{Self}} kính mời {{pronoun}}', ctx)).toBe('Cháu kính mời bác');
    expect(templateProblems('{{Self}} {{self}} {{invitation_url}}')).toEqual([]);
  });
  it('mẫu riêng trống thì quay về mẫu mặc định', () => {
    expect(buildMessage(make({ inviteMessage: '   ' }), 'Mẫu chung {{invitation_url}}', ctx)).toBe('Mẫu chung https://thiep.example.vn/invite/tokenABC1234');
  });
  it('cảnh báo mẫu thiếu link hoặc biến sai', () => {
    expect(templateProblems(DEFAULT_TEMPLATE)).toEqual([]);
    expect(templateProblems('Xin chào')).toHaveLength(1);
    expect(templateProblems('{{invitation_url}} {{abc}}')[0]).toContain('{{abc}}');
  });
  it('ngày dự lễ lấy theo sự kiện sớm nhất của khách', () => {
    expect(guestEventDate(['ceremony', 'welcome-guests'], events)).toBe('20/12');
    expect(guestEventDate(['bride-party', 'bride-welcome'], events)).toBe('19/12');
    expect(guestEventDate(['engagement'], events)).toBe(''); // sự kiện nháp không tính
    expect(guestEventDate([], events)).toBe('');
  });
});

describe('link, mã khách và nhà được mời', () => {
  it('địa chỉ gốc ưu tiên VITE_SITE_URL, rồi site.url, rồi origin; bỏ dấu / cuối', () => {
    expect(resolveBaseUrl({ ...wedding, site: { ...wedding.site, url: '' } }, 'https://a.vn/', 'http://localhost:5173')).toBe('https://a.vn');
    expect(resolveBaseUrl({ ...wedding, site: { ...wedding.site, url: 'https://b.vn' } }, undefined, 'http://localhost:5173')).toBe('https://b.vn');
    expect(resolveBaseUrl({ ...wedding, site: { ...wedding.site, url: '' } }, '', 'http://localhost:5173')).toBe('http://localhost:5173');
  });
  it('nhận ra địa chỉ chỉ dùng được trên máy mình', () => {
    expect(isLocalBaseUrl('http://localhost:5173')).toBe(true);
    expect(isLocalBaseUrl('http://192.168.1.5:5173')).toBe(true);
    expect(isLocalBaseUrl('https://thiep-cuoi-7mgh.vercel.app')).toBe(false);
  });
  it('tạo link thiệp', () => {
    expect(invitationUrl('https://a.vn/', 'tok')).toBe('https://a.vn/invite/tok');
  });
  it('mã khách mới đúng định dạng của CSDL và không trùng mã đã có', () => {
    const fixed = () => new Uint8Array([0, 1, 2, 3, 4, 5]);
    const first = newGuestId([], fixed);
    expect(first).toMatch(/^kh-[a-z0-9]{6}$/);
    expect(() => newGuestId([first], fixed)).toThrow();
    const id = newGuestId(['kh-001']);
    expect(id).toMatch(/^[A-Za-z0-9_-]{1,64}$/);
  });
  it('sự kiện theo nhà chỉ gồm sự kiện đã xác nhận (nháp bị loại)', () => {
    expect(eventsForHouse('groom', events).map((e) => e.id)).toEqual(['welcome-guests', 'ceremony']);
    expect(eventsForHouse('bride', events).map((e) => e.id)).toEqual(['bride-welcome', 'bride-party']);
  });
  it('sự kiện mặc định cho khách mới = bộ sự kiện phổ biến nhất của nhà đó', () => {
    const list = [
      make({ id: 'a', eventIds: ['ceremony', 'welcome-guests'] }),
      make({ id: 'b', eventIds: ['welcome-guests', 'ceremony'] }),
      make({ id: 'c', eventIds: ['ceremony'] }),
    ];
    expect(defaultEventIds('groom', list, events)).toEqual(['ceremony', 'welcome-guests']);
    expect(defaultEventIds('bride', list, events)).toEqual(['bride-welcome', 'bride-party']); // nhà chưa có khách → mọi sự kiện đã xác nhận
  });
  it('suy ra nhà từ sự kiện khách được mời, kể cả nhóm "cả hai"', () => {
    expect(houseOfGuest({ guestGroup: 'both', eventIds: ['bride-party'] }, events)).toBe('bride');
    expect(houseOfGuest({ guestGroup: 'both', eventIds: ['ceremony'] }, events)).toBe('groom');
    expect(houseForGroup('bride', 'groom')).toBe('bride');
    expect(houseForGroup('both', 'bride')).toBe('bride');
  });
});

describe('kiểm tra form khách', () => {
  const ok = { ...emptyForm(wedding), displayName: 'Anh Minh', eventIds: ['ceremony'] };
  it('form hợp lệ không có lỗi; số người mặc định theo cấu hình', () => {
    expect(validateGuestForm(ok)).toEqual({});
    expect(ok.maxAttendees).toBe(String(wedding.rsvp.defaultMaxAttendees));
  });
  it('bắt buộc có tên, số người từ 1 đến 20, độ dài theo CSDL', () => {
    expect(validateGuestForm({ ...ok, displayName: '  ' }).displayName).toBeTruthy();
    expect(validateGuestForm({ ...ok, eventIds: [] }).eventIds).toBeTruthy();
    expect(validateGuestForm({ ...ok, maxAttendees: '0' }).maxAttendees).toBeTruthy();
    expect(validateGuestForm({ ...ok, maxAttendees: '21' }).maxAttendees).toBeTruthy();
    expect(validateGuestForm({ ...ok, maxAttendees: '2.5' }).maxAttendees).toBeTruthy();
    expect(validateGuestForm({ ...ok, maxAttendees: '' }).maxAttendees).toBeTruthy();
    expect(validateGuestForm({ ...ok, displayName: 'a'.repeat(81) }).displayName).toBeTruthy();
    expect(validateGuestForm({ ...ok, heroMessage: 'a'.repeat(201) }).heroMessage).toBeTruthy();
    expect(validateGuestForm({ ...ok, notes: 'a'.repeat(501) }).notes).toBeTruthy();
  });
  it('chuyển form thành dữ liệu cột (đã cắt khoảng trắng, số người là số)', () => {
    expect(formToFields({ ...ok, displayName: '  Anh Minh ', maxAttendees: '3', pronoun: ' anh ' })).toMatchObject({
      display_name: 'Anh Minh',
      max_attendees: 3,
      pronoun: 'anh',
      guest_group: 'groom',
    });
    // form sửa không được gửi invite_message (để không xoá tin nhắn riêng đã lưu)
    expect('invite_message' in formToFields(ok)).toBe(false);
  });
});

describe('nhóm "cả hai nhà"', () => {
  it('thấy và được mời mặc định mọi sự kiện đã xác nhận của cả hai nhà, theo thứ tự thời gian', () => {
    const all = eventsForGroup('both', 'groom', events).map((e) => e.id);
    const confirmed = events.filter((e) => e.status === 'confirmed').map((e) => e.id);
    expect([...all].sort()).toEqual([...confirmed].sort());
    expect(new Set(events.filter((e) => confirmed.includes(e.id)).map((e) => e.audience)).size).toBeGreaterThan(1);
    expect(defaultEventIdsForGroup('both', 'groom', [], events)).toEqual(all);
  });
  it('nhóm một nhà vẫn chỉ thấy sự kiện của nhà đó', () => {
    const groom = eventsForGroup('groom', 'groom', events);
    expect(groom.every((e) => e.audience === 'groom' || e.audience === 'both')).toBe(true);
  });
});

describe('groupForEvents', () => {
  it('mời sự kiện của cả hai nhà thì tự thành nhóm both, ngược lại giữ nguyên', () => {
    expect(groupForEvents('groom', ['ceremony', 'bride-party'], events)).toBe('both');
    expect(groupForEvents('bride', ['ceremony', 'bride-party'], events)).toBe('both');
    expect(groupForEvents('groom', ['ceremony', 'welcome-guests'], events)).toBe('groom');
    expect(groupForEvents('bride', ['bride-party'], events)).toBe('bride');
  });
});
