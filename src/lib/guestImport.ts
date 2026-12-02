import type { GuestGroup, WeddingConfig, WeddingEvent } from '../types';
import { GUEST_CSV_HEADERS, parseCsv, toCsv } from './csv';
import {
  defaultEventIdsForGroup,
  emptyForm,
  groupForEvents,
  houseForGroup,
  normalizeText,
  validateGuestForm,
  type AdminGuest,
  type GuestForm,
} from './guestAdmin';

/** Nhập hàng loạt khách từ CSV (logic thuần, không gọi mạng). Chỉ THÊM MỚI, không bao giờ ghi đè khách đang có. */

export const MAX_IMPORT_ROWS = 500;

export type ImportStatus =
  /** Hợp lệ, sẽ được thêm */
  | 'ok'
  /** Trùng tên với khách đã có (hoặc dòng khác trong file): mặc định không chọn, người dùng tự quyết */
  | 'duplicate-name'
  /** guest_id đã tồn tại trong hệ thống: bỏ qua để không ghi đè khách cũ */
  | 'id-exists'
  | 'error';

export interface ImportRow {
  /** Số dòng trong file (dòng 1 là tiêu đề) */
  line: number;
  /** guest_id trong file; rỗng = hệ thống tự sinh khi thêm */
  id: string;
  form: GuestForm;
  status: ImportStatus;
  messages: string[];
}

export interface ImportPlan {
  /** Lỗi chung khiến không đọc được file (thiếu cột, file trống...) */
  fatal?: string;
  rows: ImportRow[];
}

const GROUP_ALIASES: Record<string, GuestGroup> = {
  groom: 'groom',
  'nha trai': 'groom',
  bride: 'bride',
  'nha gai': 'bride',
  both: 'both',
  'ca hai nha': 'both',
  'ca hai': 'both',
};

/** Excel tiếng Việt thường lưu CSV phân cách bằng dấu chấm phẩy; đoán theo dòng tiêu đề. */
export function detectDelimiter(text: string): string {
  const first = text.replace(/^\uFEFF/, '').split(/\r?\n/, 1)[0] ?? '';
  const semi = (first.match(/;/g) ?? []).length;
  const comma = (first.match(/,/g) ?? []).length;
  const tab = (first.match(/\t/g) ?? []).length;
  if (tab > comma && tab > semi) return '\t';
  return semi > comma ? ';' : ',';
}

const identityKey = (internalName: string | undefined, displayName: string) => normalizeText(internalName?.trim() || displayName);

export function planGuestImport(text: string, events: WeddingEvent[], existing: AdminGuest[], config: WeddingConfig): ImportPlan {
  const rows = parseCsv(text, detectDelimiter(text));
  if (rows.length === 0) return { fatal: 'File trống.', rows: [] };
  const header = rows[0].map((h) => h.trim().toLowerCase());
  const missing = ['display_name', 'guest_group'].filter((h) => !header.includes(h));
  if (missing.length > 0) {
    return { fatal: `Thiếu cột bắt buộc: ${missing.join(', ')}. Hãy tải file CSV mẫu để xem đúng tên cột.`, rows: [] };
  }
  const dataRows = rows.slice(1);
  if (dataRows.length === 0) return { fatal: 'File chỉ có dòng tiêu đề, chưa có khách nào.', rows: [] };
  if (dataRows.length > MAX_IMPORT_ROWS) return { fatal: `File có ${dataRows.length} dòng, tối đa ${MAX_IMPORT_ROWS} dòng mỗi lần nhập. Hãy chia nhỏ file.`, rows: [] };

  const col = (name: string) => header.indexOf(name);
  const knownEvents = new Set(events.map((e) => e.id));
  const existingIds = new Set(existing.map((g) => g.id));
  const seenIds = new Set<string>();
  const seenNames = new Set<string>();
  const result: ImportRow[] = [];

  dataRows.forEach((row, idx) => {
    const get = (name: string) => (col(name) >= 0 ? (row[col(name)] ?? '').trim() : '');
    const messages: string[] = [];
    let status: ImportStatus = 'ok';

    const id = get('guest_id');
    const groupRaw = get('guest_group');
    const group = GROUP_ALIASES[normalizeText(groupRaw)];
    const form = emptyForm(config);
    form.displayName = get('display_name');
    form.salutation = get('salutation');
    form.pronoun = get('pronoun');
    form.displaySuffix = get('display_suffix');
    form.heroMessage = get('hero_message');
    form.customMessage = get('custom_message');
    form.internalName = get('internal_name');
    form.notes = get('notes');
    if (get('max_attendees')) form.maxAttendees = get('max_attendees');
    if (group) {
      form.guestGroup = group;
      form.house = houseForGroup(group, 'groom');
    } else messages.push(`guest_group phải là groom, bride hoặc both (đang là "${groupRaw}")`);

    const eventIds = get('invited_event_ids').split(/[|;]/).map((s) => s.trim()).filter(Boolean);
    const unknown = eventIds.filter((e) => !knownEvents.has(e));
    if (unknown.length > 0) messages.push(`sự kiện không tồn tại: ${unknown.join(', ')}`);
    form.eventIds = eventIds.length > 0 ? [...new Set(eventIds)] : group ? defaultEventIdsForGroup(group, form.house, existing, events) : [];

    const upgraded = groupForEvents(form.guestGroup, form.eventIds, events);
    const groupNote = group && upgraded !== form.guestGroup ? 'Mời sự kiện của cả hai nhà nên được xếp nhóm "Cả hai nhà".' : '';
    if (groupNote) form.guestGroup = upgraded;

    for (const msg of Object.values(validateGuestForm(form))) if (msg) messages.push(msg);

    if (id) {
      if (!/^[A-Za-z0-9_-]{1,40}$/.test(id)) messages.push(`guest_id "${id}" chỉ được chứa chữ không dấu, số, - và _`);
      else if (seenIds.has(id)) messages.push(`guest_id "${id}" bị trùng với dòng khác trong file`);
    }

    if (messages.length > 0) status = 'error';
    else if (id && existingIds.has(id)) {
      status = 'id-exists';
      messages.push('Mã khách này đã có trong hệ thống, bỏ qua để không ghi đè.');
    } else {
      // Một người được nhận diện bằng tên nội bộ (nếu có) hoặc tên hiển thị: hai "Anh Minh" có tên nội bộ khác nhau là hai người khác nhau
      const key = identityKey(form.internalName, form.displayName);
      const dups = existing.filter((g) => identityKey(g.internalName, g.displayName) === key);
      if (dups.length > 0 || seenNames.has(key)) {
        status = 'duplicate-name';
        messages.push(dups.length > 0 ? `Trùng tên với khách đã có: ${dups.map((d) => (d.internalName ? `${d.displayName} (${d.internalName})` : d.displayName)).join(', ')}.` : 'Trùng tên với một dòng khác trong file.');
      }
    }

    if (groupNote) messages.push(groupNote);
    if (id) seenIds.add(id);
    if (form.displayName) seenNames.add(identityKey(form.internalName, form.displayName));
    result.push({ line: idx + 2, id, form, status, messages });
  });
  return { rows: result };
}

/** Dòng được chọn sẵn khi mở bản xem trước: hợp lệ thì chọn, trùng tên thì để người dùng tự quyết. */
export function defaultSelection(rows: ImportRow[]): Set<number> {
  return new Set(rows.filter((r) => r.status === 'ok').map((r) => r.line));
}

/** File CSV mẫu (cùng schema với script guests:import), dùng sự kiện thật trong cấu hình. */
export function sampleCsv(events: WeddingEvent[]): string {
  const confirmed = events.filter((e) => e.status === 'confirmed').map((e) => e.id);
  const ids = (confirmed.length > 0 ? confirmed : events.map((e) => e.id)).slice(0, 2).join('|');
  return toCsv([
    [...GUEST_CSV_HEADERS, 'internal_name'],
    ['', 'Anh Quang', 'Kính mời', 'groom', ids, '', '', '', 'cùng gia đình', 'anh', 'Nguyễn Văn Quang (bạn cấp 3)'],
    ['', 'Chị Mai', '', 'bride', ids, '2', '', '', '', 'chị', 'Trần Thị Mai (đồng nghiệp)'],
  ]);
}
