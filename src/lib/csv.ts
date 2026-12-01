import type { Guest, GuestGroup } from '../types';

/** Đọc CSV (UTF-8, có/không BOM). Hỗ trợ dấu ngoặc kép, dấu phẩy và xuống dòng trong ô, "" là dấu nháy kép. */
export function parseCsv(text: string, delimiter = ','): string[][] {
  const src = text.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (inQuotes) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          cell += '"';
          i++;
        } else inQuotes = false;
      } else cell += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === delimiter) {
      row.push(cell);
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i++;
      row.push(cell);
      cell = '';
      rows.push(row);
      row = [];
    } else cell += ch;
  }
  if (cell !== '' || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ''));
}

function escapeCell(value: string): string {
  return /[",\r\n]/.test(value) || value !== value.trim() ? `"${value.replace(/"/g, '""')}"` : value;
}

/** Ghi CSV UTF-8 có BOM để Excel đọc đúng tiếng Việt. */
export function toCsv(rows: string[][]): string {
  return '\uFEFF' + rows.map((r) => r.map(escapeCell).join(',')).join('\r\n') + '\r\n';
}

/** Khách trong file CSV. `maxAttendees` để trống = dùng mặc định trong wedding.ts */
export type GuestDraft = Omit<Guest, 'token' | 'maxAttendees'> & { maxAttendees?: number };

export const GUEST_CSV_HEADERS = [
  'guest_id',
  'display_name',
  'salutation',
  'guest_group',
  'invited_event_ids',
  'max_attendees',
  'custom_message',
  'hero_message',
  'display_suffix',
  'pronoun',
] as const;

export interface GuestImportResult {
  guests: GuestDraft[];
  errors: string[];
}

const GROUPS: GuestGroup[] = ['groom', 'bride', 'both'];

/**
 * Chuyển nội dung CSV khách mời thành danh sách + danh sách lỗi (kèm số dòng).
 * `invited_event_ids` ngăn cách nhau bằng dấu `|` hoặc `;` (vd: welcome-guests|ceremony).
 * Nếu truyền `knownEventIds`, id sự kiện lạ sẽ bị báo lỗi.
 */
export function parseGuestCsv(text: string, knownEventIds?: string[]): GuestImportResult {
  const rows = parseCsv(text);
  const errors: string[] = [];
  if (rows.length === 0) return { guests: [], errors: ['File CSV trống.'] };

  const header = rows[0].map((h) => h.trim().toLowerCase());
  const required = ['guest_id', 'display_name', 'guest_group', 'invited_event_ids'];
  const missing = required.filter((h) => !header.includes(h));
  if (missing.length > 0) return { guests: [], errors: [`Thiếu cột bắt buộc: ${missing.join(', ')}`] };
  const col = (name: string) => header.indexOf(name);

  const guests: GuestDraft[] = [];
  const seen = new Set<string>();
  rows.slice(1).forEach((row, idx) => {
    const line = idx + 2;
    const get = (name: string) => (col(name) >= 0 ? (row[col(name)] ?? '').trim() : '');
    const id = get('guest_id');
    const displayName = get('display_name');
    const group = get('guest_group').toLowerCase() as GuestGroup;
    const events = get('invited_event_ids').split(/[|;]/).map((s) => s.trim()).filter(Boolean);
    const maxRaw = get('max_attendees');
    const max = maxRaw === '' ? undefined : Number(maxRaw);
    const lineErrors: string[] = [];

    if (!id) lineErrors.push('thiếu guest_id');
    else if (!/^[A-Za-z0-9_-]+$/.test(id)) lineErrors.push(`guest_id "${id}" chỉ được chứa chữ không dấu, số, - và _`);
    else if (seen.has(id)) lineErrors.push(`guest_id "${id}" bị trùng`);
    if (!displayName) lineErrors.push('thiếu display_name');
    if (displayName.length > 80) lineErrors.push('display_name quá dài (tối đa 80 ký tự)');
    if (!GROUPS.includes(group)) lineErrors.push(`guest_group phải là groom, bride hoặc both (đang là "${get('guest_group')}")`);
    if (max !== undefined && (!Number.isInteger(max) || max < 1 || max > 20)) lineErrors.push('max_attendees phải để trống (dùng mặc định) hoặc là số nguyên từ 1 đến 20');
    if (get('hero_message').length > 200) lineErrors.push('hero_message quá dài (tối đa 200 ký tự)');
    if (get('display_suffix').length > 60) lineErrors.push('display_suffix quá dài (tối đa 60 ký tự)');
    if (get('pronoun').length > 30) lineErrors.push('pronoun quá dài (tối đa 30 ký tự)');
    if (events.length === 0) lineErrors.push('invited_event_ids đang trống');
    if (knownEventIds) {
      const unknown = events.filter((e) => !knownEventIds.includes(e));
      if (unknown.length > 0) lineErrors.push(`sự kiện không tồn tại: ${unknown.join(', ')}`);
    }

    if (lineErrors.length > 0) {
      errors.push(`Dòng ${line}: ${lineErrors.join('; ')}`);
      return;
    }
    seen.add(id);
    guests.push({
      id,
      displayName,
      salutation: get('salutation') || undefined,
      guestGroup: group,
      invitedEventIds: events,
      maxAttendees: max,
      customMessage: get('custom_message') || undefined,
      heroMessage: get('hero_message') || undefined,
      displaySuffix: get('display_suffix') || undefined,
      pronoun: get('pronoun') || undefined,
    });
  });
  return { guests, errors };
}
