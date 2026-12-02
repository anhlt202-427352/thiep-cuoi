import type { GuestGroup, WeddingConfig, WeddingEvent } from '../types';

/** Logic thuần (không gọi mạng) của trang quản lý khách: tìm kiếm, lọc, thống kê, mẫu tin nhắn, kiểm tra form. */

export type House = 'groom' | 'bride';
export type RsvpState = 'attending' | 'declined' | 'pending';

export interface AdminRsvp {
  status: 'attending' | 'declined';
  attendeeCount: number;
  note?: string;
  updatedAt: string;
}

export interface AdminGuest {
  id: string;
  token: string;
  displayName: string;
  internalName?: string;
  salutation?: string;
  guestGroup: GuestGroup;
  maxAttendees: number;
  customMessage?: string;
  heroMessage?: string;
  displaySuffix?: string;
  pronoun?: string;
  notes?: string;
  /** Mẫu tin nhắn riêng của khách; undefined = dùng mẫu mặc định */
  inviteMessage?: string;
  invitedInPerson: boolean;
  onlineSent: boolean;
  createdAt: string;
  eventIds: string[];
  rsvp: AdminRsvp | null;
}

// ───────────────────────── Văn bản & tìm kiếm ─────────────────────────

/** Bỏ dấu tiếng Việt, đ→d, hạ chữ thường, gộp khoảng trắng. */
export function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export function matchesSearch(guest: AdminGuest, query: string): boolean {
  const q = normalizeText(query);
  if (!q) return true;
  const haystack = normalizeText([guest.displayName, guest.internalName, guest.notes, guest.pronoun].filter(Boolean).join(' '));
  return q.split(' ').every((part) => haystack.includes(part));
}

/** Các khách có thể bị trùng với tên đang nhập (so khớp sau khi bỏ dấu/hoa thường). */
export function findDuplicates(names: Array<string | undefined>, guests: AdminGuest[], excludeId?: string): AdminGuest[] {
  const wanted = names.map((n) => normalizeText(n ?? '')).filter(Boolean);
  if (wanted.length === 0) return [];
  return guests.filter((g) => {
    if (g.id === excludeId) return false;
    const existing = [g.displayName, g.internalName].map((n) => normalizeText(n ?? '')).filter(Boolean);
    return wanted.some((w) => existing.includes(w));
  });
}

// ───────────────────────── Lọc, sắp xếp, thống kê ─────────────────────────

export interface GuestFilters {
  query: string;
  group: GuestGroup | 'all';
  invited: 'all' | 'yes' | 'no';
  sent: 'all' | 'yes' | 'no';
  rsvp: 'all' | RsvpState;
}

export const DEFAULT_FILTERS: GuestFilters = { query: '', group: 'all', invited: 'all', sent: 'all', rsvp: 'all' };

export type SortKey = 'newest' | 'oldest' | 'name-asc' | 'name-desc' | 'unsent-first';

export function rsvpState(guest: AdminGuest): RsvpState {
  return guest.rsvp ? guest.rsvp.status : 'pending';
}

const triState = (value: GuestFilters['invited'], flag: boolean) => value === 'all' || (value === 'yes') === flag;

export function filterGuests(guests: AdminGuest[], f: GuestFilters): AdminGuest[] {
  return guests.filter(
    (g) =>
      matchesSearch(g, f.query) &&
      (f.group === 'all' || g.guestGroup === f.group) &&
      triState(f.invited, g.invitedInPerson) &&
      triState(f.sent, g.onlineSent) &&
      (f.rsvp === 'all' || rsvpState(g) === f.rsvp),
  );
}

const byName = (a: AdminGuest, b: AdminGuest) => a.displayName.localeCompare(b.displayName, 'vi', { sensitivity: 'base' });
const byCreated = (a: AdminGuest, b: AdminGuest) => a.createdAt.localeCompare(b.createdAt);

export function sortGuests(guests: AdminGuest[], key: SortKey): AdminGuest[] {
  const list = [...guests];
  switch (key) {
    case 'newest':
      return list.sort((a, b) => byCreated(b, a));
    case 'oldest':
      return list.sort(byCreated);
    case 'name-asc':
      return list.sort(byName);
    case 'name-desc':
      return list.sort((a, b) => byName(b, a));
    case 'unsent-first':
      return list.sort((a, b) => Number(a.onlineSent) - Number(b.onlineSent) || byName(a, b));
  }
}

export interface GuestStats {
  total: number;
  invitedInPerson: number;
  onlineSent: number;
  /** Chưa được gửi thiệp online */
  unsent: number;
  attending: number;
  declined: number;
  pending: number;
  /** Tổng số người đã xác nhận tham dự */
  attendees: number;
  /** % khách đã được gửi thiệp online (0–100, làm tròn) */
  sentPercent: number;
  invitedPercent: number;
}

export function computeStats(guests: AdminGuest[]): GuestStats {
  const total = guests.length;
  const invitedInPerson = guests.filter((g) => g.invitedInPerson).length;
  const onlineSent = guests.filter((g) => g.onlineSent).length;
  const attending = guests.filter((g) => g.rsvp?.status === 'attending').length;
  const declined = guests.filter((g) => g.rsvp?.status === 'declined').length;
  const attendees = guests.reduce((sum, g) => sum + (g.rsvp?.status === 'attending' ? g.rsvp.attendeeCount : 0), 0);
  const pct = (n: number) => (total === 0 ? 0 : Math.round((n / total) * 100));
  return {
    total,
    invitedInPerson,
    onlineSent,
    unsent: total - onlineSent,
    attending,
    declined,
    pending: total - attending - declined,
    attendees,
    sentPercent: pct(onlineSent),
    invitedPercent: pct(invitedInPerson),
  };
}

// ───────────────────────── Link & mã khách ─────────────────────────

/** Địa chỉ gốc dùng để tạo link thiệp: ưu tiên VITE_SITE_URL / site.url, nếu không thì địa chỉ đang mở trang quản lý. */
export function resolveBaseUrl(config: WeddingConfig, envSiteUrl: string | undefined, origin: string): string {
  const configured = (envSiteUrl || config.site.url || '').trim();
  return (configured || origin).replace(/\/+$/, '');
}

export function isLocalBaseUrl(baseUrl: string): boolean {
  try {
    const host = new URL(baseUrl).hostname;
    return host === 'localhost' || host === '127.0.0.1' || host === '::1' || host.endsWith('.local') || /^192\.168\./.test(host) || /^10\./.test(host);
  } catch {
    return false;
  }
}

export function invitationUrl(baseUrl: string, token: string): string {
  return `${baseUrl.replace(/\/+$/, '')}/invite/${token}`;
}

const ID_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';

/** Mã khách dạng `kh-ab3x9k`, bảo đảm không trùng với các mã đã có. Token thiệp được sinh riêng (src/lib/token.ts). */
export function newGuestId(existingIds: Iterable<string>, random: (n: number) => Uint8Array = defaultRandom): string {
  const taken = new Set(existingIds);
  for (let attempt = 0; attempt < 50; attempt++) {
    const bytes = random(6);
    let id = 'kh-';
    for (const b of bytes) id += ID_ALPHABET[b % ID_ALPHABET.length];
    if (!taken.has(id)) return id;
  }
  throw new Error('Không tạo được mã khách duy nhất');
}

function defaultRandom(n: number): Uint8Array {
  const buf = new Uint8Array(n);
  globalThis.crypto.getRandomValues(buf);
  return buf;
}

// ───────────────────────── Sự kiện theo nhà ─────────────────────────

/** Sự kiện đã xác nhận của một nhà (audience trùng nhà hoặc `both`). */
export function eventsForHouse(house: House, events: WeddingEvent[]): WeddingEvent[] {
  return events.filter((e) => e.status === 'confirmed' && (e.audience === house || e.audience === 'both'));
}

/** Suy ra nhà từ danh sách sự kiện đã mời (dùng khi mở form sửa). */
export function houseOfGuest(guest: Pick<AdminGuest, 'guestGroup' | 'eventIds'>, events: WeddingEvent[]): House {
  const invited = events.filter((e) => guest.eventIds.includes(e.id));
  if (invited.some((e) => e.audience === 'bride')) return 'bride';
  if (invited.some((e) => e.audience === 'groom')) return 'groom';
  return guest.guestGroup === 'bride' ? 'bride' : 'groom';
}

/** Ngày (dd/mm) của sự kiện sớm nhất khách được mời; rỗng nếu không có. */
export function guestEventDate(eventIds: string[], events: WeddingEvent[]): string {
  const invited = events
    .filter((e) => eventIds.includes(e.id) && e.status === 'confirmed')
    .sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`));
  const first = invited[0];
  if (!first) return '';
  const [, month, day] = first.date.split('-');
  return `${day}/${month}`;
}

// ───────────────────────── Mẫu tin nhắn ─────────────────────────

export const TEMPLATE_VARIABLES = [
  { name: 'guest_name', hint: 'Tên khách mời (tên nội bộ, nếu trống thì tên hiển thị)' },
  { name: 'guest_display_name', hint: 'Tên hiển thị trên thiệp' },
  { name: 'invitation_url', hint: 'Link thiệp cá nhân hoá' },
  { name: 'event_date', hint: 'Ngày dự lễ của khách, ví dụ 20/12' },
  { name: 'salutation', hint: 'Lời xưng hô đầu thiệp, ví dụ "Kính mời" (trống thì dùng mặc định)' },
  { name: 'pronoun', hint: 'Cách gọi khách, ví dụ "anh", "chị" (trống thì dùng mặc định)' },
  { name: 'display_suffix', hint: 'Phần đi kèm, ví dụ "cùng gia đình" (trống thì bỏ qua)' },
  { name: 'self', hint: 'Cách mình xưng, tự suy ra từ cách gọi khách: gọi anh/chị thì "em", gọi em thì "anh", gọi cô/chú/bác thì "cháu"' },
  { name: 'Self', hint: 'Như self nhưng viết hoa chữ đầu, dùng khi đứng đầu câu: "Em", "Anh", "Cháu"' },
] as const;

/** Các biến cũng được viết bằng một cặp ngoặc, giống câu chào ở thiệp: {salutation} {pronoun} {display_suffix}. */
const SINGLE_BRACE_VARIABLES = ['salutation', 'pronoun', 'display_suffix', 'self', 'Self'];

/**
 * Cách xưng của mình với khách, suy ra từ cách gọi khách (chữ đầu của `pronoun`, không phân biệt dấu/hoa thường).
 * Người gửi mặc định là chú rể nên gọi khách là "em" thì xưng "anh"; đổi bằng `ctx.selfToYounger` nếu cô dâu gửi.
 * Gọi kiểu khác chưa biết thì xưng "em".
 */
const SELF_BY_PRONOUN: Record<string, string> = {
  anh: 'em', chi: 'em', thay: 'em',
  bac: 'cháu', chu: 'cháu', co: 'cháu', di: 'cháu', mo: 'cháu', thim: 'cháu', ong: 'cháu', ba: 'cháu', duong: 'cháu',
  ban: 'mình', cau: 'mình', to: 'mình', minh: 'mình',
};

export function selfPronoun(pronoun: string | undefined, selfToYounger = 'anh'): string {
  const first = normalizeText(pronoun ?? '').split(' ')[0] ?? '';
  if (!first) return SELF_BY_PRONOUN.ban;
  if (first === 'em') return selfToYounger;
  return SELF_BY_PRONOUN[first] ?? 'em';
}

const capitalize = (v: string) => (v ? v[0].toLocaleUpperCase('vi') + v.slice(1) : v);

export const DEFAULT_TEMPLATE = '{salutation} {pronoun} {display_suffix} đến chung vui cùng Trang và Tuấn Anh nhé!\n{{invitation_url}}';

export interface MessageContext {
  baseUrl: string;
  events: WeddingEvent[];
  /** Lời xưng hô / cách gọi dùng khi khách chưa có (lấy từ wedding.texts.invitation) */
  defaultSalutation?: string;
  defaultPronoun?: string;
  /** Cách xưng với khách nhỏ tuổi hơn (khách được gọi là "em"); mặc định "anh" (người gửi là chú rể) */
  selfToYounger?: string;
}

export function templateValues(guest: AdminGuest, ctx: MessageContext): Record<string, string> {
  const pronoun = guest.pronoun?.trim() || ctx.defaultPronoun || 'bạn';
  const self = selfPronoun(pronoun, ctx.selfToYounger);
  return {
    guest_name: guest.internalName?.trim() || guest.displayName,
    guest_display_name: guest.displayName,
    invitation_url: invitationUrl(ctx.baseUrl, guest.token),
    event_date: guestEventDate(guest.eventIds, ctx.events),
    salutation: guest.salutation?.trim() || ctx.defaultSalutation || 'Trân trọng kính mời',
    pronoun,
    display_suffix: guest.displaySuffix?.trim() ?? '',
    self,
    Self: capitalize(self),
  };
}

/** Tên biến khớp đúng hoa/thường trước ({{Self}} khác {{self}}), không có thì thử chữ thường. */
function lookup(values: Record<string, string>, name: string): string | undefined {
  if (name in values) return values[name];
  const lower = name.toLowerCase();
  return lower in values ? values[lower] : undefined;
}

/** Thay {{biến}} (cho phép khoảng trắng trong ngoặc). Biến lạ được giữ nguyên để người dùng nhìn thấy lỗi. */
export function renderTemplate(template: string, values: Record<string, string>): string {
  return template
    .replace(/\{\{\s*([a-z_]+)\s*\}\}/gi, (whole, name: string) => lookup(values, name) ?? whole)
    .replace(/\{\s*([a-z_]+)\s*\}/gi, (whole, name: string) => (SINGLE_BRACE_VARIABLES.some((v) => v.toLowerCase() === name.toLowerCase()) ? lookup(values, name) ?? whole : whole))
    .replace(/[ \t]{2,}/g, ' ') // biến rỗng (vd. display_suffix) không để lại khoảng trắng thừa
    .replace(/[ \t]+\n/g, '\n')
    .replace(/ +([,.!?;:])/g, '$1');
}

/** Tin nhắn hoàn chỉnh của một khách: mẫu riêng nếu có, không thì mẫu mặc định. */
export function buildMessage(guest: AdminGuest, defaultTemplate: string, ctx: MessageContext): string {
  const template = guest.inviteMessage?.trim() ? guest.inviteMessage : defaultTemplate || DEFAULT_TEMPLATE;
  return renderTemplate(template, templateValues(guest, ctx)).trim();
}

/** Cảnh báo về một mẫu tin nhắn (thiếu link, biến sai tên). */
export function templateProblems(template: string): string[] {
  const problems: string[] = [];
  if (!/\{\{\s*invitation_url\s*\}\}/i.test(template)) problems.push('Mẫu chưa có {{invitation_url}} nên tin nhắn sẽ không kèm link thiệp.');
  const known = new Set<string>(TEMPLATE_VARIABLES.map((v) => v.name));
  const unknown = new Set<string>();
  for (const m of template.matchAll(/\{\{\s*([a-z_]+)\s*\}\}/gi)) if (!known.has(m[1].toLowerCase())) unknown.add(m[1]);
  if (unknown.size > 0) problems.push(`Biến không tồn tại: ${[...unknown].map((n) => `{{${n}}}`).join(', ')}.`);
  return problems;
}

// ───────────────────────── Form thêm / sửa ─────────────────────────

export interface GuestForm {
  displayName: string;
  internalName: string;
  guestGroup: GuestGroup;
  house: House;
  salutation: string;
  pronoun: string;
  maxAttendees: string;
  notes: string;
  displaySuffix: string;
  heroMessage: string;
  customMessage: string;
  /** Các sự kiện được mời (id trong wedding.events) */
  eventIds: string[];
}

type TextKey = Exclude<keyof GuestForm, 'eventIds' | 'guestGroup' | 'house'>;

export type GuestFormErrors = Partial<Record<keyof GuestForm, string>>;

export function emptyForm(config: WeddingConfig): GuestForm {
  return {
    displayName: '',
    internalName: '',
    guestGroup: 'groom',
    house: 'groom',
    salutation: '',
    pronoun: '',
    maxAttendees: String(config.rsvp.defaultMaxAttendees),
    notes: '',
    displaySuffix: '',
    heroMessage: '',
    customMessage: '',
    eventIds: [],
  };
}

export function formFromGuest(guest: AdminGuest, events: WeddingEvent[]): GuestForm {
  return {
    displayName: guest.displayName,
    internalName: guest.internalName ?? '',
    guestGroup: guest.guestGroup,
    house: houseOfGuest(guest, events),
    salutation: guest.salutation ?? '',
    pronoun: guest.pronoun ?? '',
    maxAttendees: String(guest.maxAttendees),
    notes: guest.notes ?? '',
    displaySuffix: guest.displaySuffix ?? '',
    heroMessage: guest.heroMessage ?? '',
    customMessage: guest.customMessage ?? '',
    eventIds: [...guest.eventIds],
  };
}

const LIMITS: Array<[TextKey, number, string]> = [
  ['displayName', 80, 'Tên hiển thị'],
  ['internalName', 80, 'Tên khách mời'],
  ['salutation', 40, 'Lời mở đầu'],
  ['pronoun', 30, 'Cách xưng hô'],
  ['displaySuffix', 60, 'Dòng phụ dưới tên'],
  ['heroMessage', 200, 'Câu chào ở ảnh bìa'],
  ['customMessage', 300, 'Lời nhắn riêng'],
  ['notes', 500, 'Ghi chú'],
];

/** Kiểm tra form theo đúng giới hạn của cơ sở dữ liệu để báo lỗi sớm, bằng tiếng Việt. */
export function validateGuestForm(form: GuestForm): GuestFormErrors {
  const errors: GuestFormErrors = {};
  if (!form.displayName.trim()) errors.displayName = 'Vui lòng nhập tên hiển thị trên thiệp.';
  for (const [key, max, label] of LIMITS) {
    if (form[key].trim().length > max && !errors[key]) errors[key] = `${label} tối đa ${max} ký tự.`;
  }
  if (form.eventIds.length === 0) errors.eventIds = 'Chọn ít nhất một sự kiện mà khách được mời.';
  const max = Number(form.maxAttendees);
  if (!form.maxAttendees.trim() || !Number.isInteger(max) || max < 1 || max > 20) {
    errors.maxAttendees = 'Số người tối đa phải là số nguyên từ 1 đến 20.';
  }
  return errors;
}

/**
 * Sự kiện mặc định khi thêm khách của một nhà: bộ sự kiện mà phần lớn khách nhà đó đang được mời
 * (để khách mới được mời giống các khách cũ); nhà chưa có khách nào thì lấy mọi sự kiện đã xác nhận của nhà đó.
 */
export function defaultEventIds(house: House, guests: AdminGuest[], events: WeddingEvent[]): string[] {
  const allowed = new Set(eventsForHouse(house, events).map((e) => e.id));
  const counts = new Map<string, { ids: string[]; n: number }>();
  for (const g of guests) {
    if (houseOfGuest(g, events) !== house) continue;
    const ids = g.eventIds.filter((id) => allowed.has(id)).sort();
    if (ids.length === 0) continue;
    const key = ids.join('|');
    counts.set(key, { ids, n: (counts.get(key)?.n ?? 0) + 1 });
  }
  const best = [...counts.values()].sort((a, b) => b.n - a.n)[0];
  return best ? best.ids : eventsForHouse(house, events).map((e) => e.id);
}

/** Sự kiện đã xác nhận có thể mời một khách thuộc nhóm này: nhóm "cả hai nhà" thấy mọi sự kiện, còn lại chỉ của nhà tương ứng. */
export function eventsForGroup(group: GuestGroup, house: House, events: WeddingEvent[]): WeddingEvent[] {
  if (group === 'both') return events.filter((e) => e.status === 'confirmed').sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`));
  return eventsForHouse(house, events);
}

/** Sự kiện mặc định khi thêm khách: nhóm "cả hai nhà" được mời mọi sự kiện; nhóm khác theo bộ sự kiện phổ biến của nhà đó. */
export function defaultEventIdsForGroup(group: GuestGroup, house: House, guests: AdminGuest[], events: WeddingEvent[]): string[] {
  return group === 'both' ? eventsForGroup('both', house, events).map((e) => e.id) : defaultEventIds(house, guests, events);
}

/**
 * Trang thiệp chỉ cho khách thấy sự kiện đúng nhóm (nhà trai/nhà gái) hoặc "cả hai nhà".
 * Khách được mời cả sự kiện của nhà trai lẫn nhà gái thì phải thuộc nhóm "cả hai nhà", nếu không một nửa sự kiện sẽ bị ẩn.
 */
export function groupForEvents(group: GuestGroup, eventIds: string[], events: WeddingEvent[]): GuestGroup {
  const audiences = new Set(events.filter((e) => eventIds.includes(e.id)).map((e) => e.audience));
  return audiences.has('groom') && audiences.has('bride') ? 'both' : group;
}

/** Dữ liệu gửi cho hàm admin_create_guest / admin_update_guest (khoá theo tên cột trong CSDL). */
export function formToFields(form: GuestForm): Record<string, string | number> {
  return {
    display_name: form.displayName.trim(),
    internal_name: form.internalName.trim(),
    salutation: form.salutation.trim(),
    guest_group: form.guestGroup,
    max_attendees: Number(form.maxAttendees),
    custom_message: form.customMessage.trim(),
    hero_message: form.heroMessage.trim(),
    display_suffix: form.displaySuffix.trim(),
    pronoun: form.pronoun.trim(),
    notes: form.notes.trim(),
  };
}

/** Khi chọn nhóm nhà trai/nhà gái thì nhà được mời mặc định trùng nhóm (nhóm "cả hai" giữ nguyên nhà đang chọn). */
export function houseForGroup(group: GuestGroup, current: House): House {
  return group === 'groom' || group === 'bride' ? group : current;
}

export const GROUP_LABEL: Record<GuestGroup, string> = { groom: 'Nhà trai', bride: 'Nhà gái', both: 'Cả hai nhà' };
export const RSVP_LABEL: Record<RsvpState, string> = { attending: 'Tham dự', declined: 'Từ chối', pending: 'Chưa phản hồi' };
