import { isPlausibleToken } from '../lib/token';
import type { RsvpInput } from '../lib/validation';
import type { Guest, GuestbookEntry, RSVP } from '../types';
import { ServiceError, type BackendAdapter, type InvitationData } from './types';

/**
 * CHẾ ĐỘ PRODUCTION — gọi các hàm RPC trong supabase/migrations/0001_init.sql qua REST.
 * Chỉ dùng ANON KEY (công khai). Bảng `guests` KHÔNG mở cho truy vấn công khai:
 * mọi quyền đọc/ghi đi qua hàm SECURITY DEFINER kiểm tra token ở phía server.
 *
 * TRẠNG THÁI: SQL đã chạy thử trên PostgreSQL cục bộ và adapter đã thử với máy chủ giả lập,
 * nhưng CHƯA được chạy thử với một dự án Supabase thật.
 * Hãy làm theo README mục "Chuyển sang production" và kiểm thử trước khi gửi thiệp.
 */
const ERROR_MESSAGES: Record<string, string> = {
  ERR_INVALID_TOKEN: 'Link mời không hợp lệ.',
  ERR_INVALID_STATUS: 'Trạng thái phản hồi không hợp lệ.',
  ERR_ATTENDEES: 'Số người tham dự không hợp lệ so với thiệp mời.',
  ERR_NOTE_TOO_LONG: 'Ghi chú quá dài.',
  ERR_RSVP_LOCKED: 'Phản hồi đã được ghi nhận và không thể thay đổi.',
  ERR_INVALID_WISH: 'Lời chúc chưa hợp lệ (độ dài tên hoặc nội dung).',
  ERR_RATE_LIMIT: 'Bạn gửi hơi nhanh, vui lòng đợi một chút rồi gửi lại nhé.',
};

function friendlyMessage(raw: unknown): string {
  const text = typeof raw === 'string' ? raw : '';
  for (const [code, message] of Object.entries(ERROR_MESSAGES)) {
    if (text.includes(code)) return message;
  }
  return 'Có lỗi xảy ra, vui lòng thử lại sau.';
}

export function createSupabaseAdapter(url: string, anonKey: string): BackendAdapter {
  const base = url.replace(/\/$/, '');

  async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
    let response: Response;
    try {
      response = await fetch(`${base}/rest/v1/rpc/${fn}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: anonKey, Authorization: `Bearer ${anonKey}` },
        body: JSON.stringify(args),
      });
    } catch {
      throw new ServiceError('Không kết nối được máy chủ. Vui lòng kiểm tra mạng và thử lại.');
    }
    const body: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      const message = (body as { message?: string } | null)?.message;
      throw new ServiceError(friendlyMessage(message));
    }
    return body as T;
  }

  type RsvpRow = { guestId: string; status: RSVP['status']; attendeeCount: number; note: string | null; updatedAt: string };
  const toRsvp = (r: RsvpRow): RSVP => ({ ...r, note: r.note ?? undefined });

  return {
    mode: 'supabase',

    async getInvitation(token): Promise<InvitationData | null> {
      if (!isPlausibleToken(token)) return null;
      type Row = (Guest & { rsvp: RsvpRow | null }) | null;
      const row = await rpc<Row>('get_invitation', { p_token: token });
      if (!row) return null;
      const { rsvp, ...guestFields } = row;
      return { guest: { ...guestFields, token }, rsvp: rsvp ? toRsvp(rsvp) : null };
    },

    async submitRsvp(token, input: RsvpInput): Promise<RSVP> {
      const row = await rpc<RsvpRow>('submit_rsvp', {
        p_token: token,
        p_status: input.status,
        p_attendee_count: input.attendeeCount,
        p_note: input.note ?? null,
      });
      return toRsvp(row);
    },

    async listWishes(): Promise<GuestbookEntry[]> {
      type Row = { id: string; name: string; message: string; createdAt: string };
      const rows = await rpc<Row[]>('list_approved_wishes', { p_limit: 100 });
      return rows.map((r) => ({ ...r, status: 'approved' as const }));
    },

    async submitWish({ name, message, token }) {
      await rpc<unknown>('submit_wish', { p_name: name, p_message: message, p_token: token ?? null });
      return { entry: null, pendingApproval: true };
    },
  };
}
