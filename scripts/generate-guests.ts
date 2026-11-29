/**
 * Biến danh sách khách (CSV từ Google Sheets/Excel) thành:
 *   1. output/guests-with-links.csv  — thêm cột token + invitation_url để bạn gửi link cho từng khách
 *   2. output/guests-import.sql      — nhập khách vào Supabase (SQL Editor)
 *
 * Cách dùng:
 *   npm run guests:import -- samples/guests-sample.csv --base-url https://ten-cua-ban.vercel.app
 *
 * - Token sinh bằng bộ sinh số ngẫu nhiên an toàn (crypto), không dựa trên tên khách.
 * - Chạy lại script: khách cũ GIỮ NGUYÊN token (đọc từ output/guests-with-links.csv), chỉ khách mới được cấp token mới.
 * - Thư mục output/ đã nằm trong .gitignore — danh sách khách thật không được đưa lên Git.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { wedding } from '../src/config/wedding.ts';
import { GUEST_CSV_HEADERS, parseCsv, parseGuestCsv, toCsv } from '../src/lib/csv.ts';
import { resolveMaxAttendees } from '../src/lib/message.ts';
import { generateToken } from '../src/lib/token.ts';

const args = process.argv.slice(2);
const baseUrlIdx = args.indexOf('--base-url');
const input = args.find((a, i) => !a.startsWith('--') && (baseUrlIdx < 0 || i !== baseUrlIdx + 1));
const baseUrl = ((baseUrlIdx >= 0 ? args[baseUrlIdx + 1] : process.env.VITE_SITE_URL) ?? '').replace(/\/$/, '');

if (!input || !baseUrl) {
  console.error('Cách dùng: npm run guests:import -- <file.csv> --base-url https://ten-cua-ban.vercel.app');
  console.error('(Thiếu địa chỉ web sau --base-url: hãy dán địa chỉ Vercel của bạn, có https://)');
  process.exit(1);
}

const { guests, errors } = parseGuestCsv(readFileSync(input, 'utf8'), wedding.events.map((e) => e.id));
if (errors.length > 0) {
  console.error(`Phát hiện ${errors.length} lỗi trong file CSV — chưa tạo file đầu ra:\n- ${errors.join('\n- ')}`);
  process.exit(1);
}

mkdirSync('output', { recursive: true });
const linksPath = 'output/guests-with-links.csv';

// Giữ nguyên token đã cấp ở lần chạy trước
const existing = new Map<string, string>();
if (existsSync(linksPath)) {
  const [header, ...rows] = parseCsv(readFileSync(linksPath, 'utf8'));
  const idCol = header.indexOf('guest_id');
  const tokenCol = header.indexOf('token');
  for (const row of rows) if (row[idCol] && row[tokenCol]) existing.set(row[idCol], row[tokenCol]);
}

const used = new Set(existing.values());
const withTokens = guests.map((g) => {
  let token = existing.get(g.id);
  if (!token) {
    do token = generateToken(); while (used.has(token));
    used.add(token);
  }
  return { ...g, token };
});

const csvRows: string[][] = [
  [...GUEST_CSV_HEADERS, 'token', 'invitation_url', 'rsvp_status', 'attendee_count'],
  ...withTokens.map((g) => [
    g.id, g.displayName, g.salutation ?? '', g.guestGroup, g.invitedEventIds.join('|'), g.maxAttendees === undefined ? '' : String(g.maxAttendees),
    g.customMessage ?? '', g.heroMessage ?? '', g.displaySuffix ?? '', g.pronoun ?? '', g.token, `${baseUrl}/invite/${g.token}`, '', '',
  ]),
];
writeFileSync(linksPath, toCsv(csvRows));

const q = (s: string | undefined) => (s === undefined || s === '' ? 'null' : `'${s.replace(/'/g, "''")}'`);
const sql = [
  '-- Sinh tự động bởi scripts/generate-guests.ts — chạy trong Supabase SQL Editor (sau khi đã chạy 0001_init.sql).',
  '-- Khách đã tồn tại sẽ được cập nhật thông tin nhưng GIỮ NGUYÊN token.',
  'begin;',
  ...withTokens.flatMap((g) => [
    `insert into public.guests (id, token, display_name, salutation, guest_group, max_attendees, custom_message, hero_message, display_suffix, pronoun)`,
    `values (${q(g.id)}, ${q(g.token)}, ${q(g.displayName)}, ${q(g.salutation)}, ${q(g.guestGroup)}, ${resolveMaxAttendees(g.maxAttendees, wedding)}, ${q(g.customMessage)}, ${q(g.heroMessage)}, ${q(g.displaySuffix)}, ${q(g.pronoun)})`,
    `on conflict (id) do update set display_name = excluded.display_name, salutation = excluded.salutation,`,
    `  guest_group = excluded.guest_group, max_attendees = excluded.max_attendees, custom_message = excluded.custom_message, hero_message = excluded.hero_message, display_suffix = excluded.display_suffix, pronoun = excluded.pronoun;`,
    `delete from public.guest_events where guest_id = ${q(g.id)};`,
    `insert into public.guest_events (guest_id, event_id) values ${g.invitedEventIds.map((e) => `(${q(g.id)}, ${q(e)})`).join(', ')};`,
  ]),
  'commit;',
  '',
].join('\n');
writeFileSync('output/guests-import.sql', sql);

const newCount = withTokens.filter((g) => !existing.has(g.id)).length;
console.log(`Đã xử lý ${withTokens.length} khách (${newCount} token mới).`);
console.log('→ output/guests-with-links.csv  (gửi link cho khách)');
console.log('→ output/guests-import.sql      (chạy trong Supabase SQL Editor)');
console.log('Lưu ý: hai file này chứa dữ liệu khách thật — đừng đăng công khai hay commit lên Git.');
