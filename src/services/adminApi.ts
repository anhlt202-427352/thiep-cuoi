import { generateToken } from '../lib/token';
import type { AdminGuest, AdminRsvp } from '../lib/guestAdmin';
import type { GuestGroup } from '../types';
import type { AdminWish, WishStatus } from '../lib/wishAdmin';

/**
 * API quản trị (Guest Manager). Không thêm backend riêng, không thêm thư viện:
 *  - Đăng nhập bằng Supabase Auth (GoTrue REST) với email + mật khẩu của tài khoản admin.
 *  - Mọi thao tác dữ liệu đi qua PostgREST bằng token của CHÍNH người đăng nhập; quyền thật nằm ở RLS
 *    (chỉ người trong bảng `admins` đọc/ghi được) — ẩn trang ở frontend chỉ để tiện, không phải bảo mật.
 *  - Chỉ dùng anon key (công khai). KHÔNG bao giờ đặt service_role key ở frontend.
 */

export class AdminError extends Error {
  constructor(message: string, readonly code = 'ERR_UNKNOWN') {
    super(message);
    this.name = 'AdminError';
  }
}

export interface Session {
  accessToken: string;
  refreshToken: string;
  /** Mốc hết hạn của access token, tính bằng giây (epoch) */
  expiresAt: number;
  email: string;
}

export interface SessionStore {
  load(): Session | null;
  save(session: Session | null): void;
}

export const SESSION_KEY = 'wedding-admin-session';

export function browserSessionStore(): SessionStore {
  return {
    load() {
      try {
        const raw = localStorage.getItem(SESSION_KEY);
        if (!raw) return null;
        const s = JSON.parse(raw) as Partial<Session>;
        return s.accessToken && s.refreshToken && typeof s.expiresAt === 'number' ? (s as Session) : null;
      } catch {
        return null;
      }
    },
    save(session) {
      try {
        if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
        else localStorage.removeItem(SESSION_KEY);
      } catch {
        /* trình duyệt chặn lưu trữ: vẫn dùng được trong phiên hiện tại */
      }
    },
  };
}

const ERROR_MESSAGES: Record<string, string> = {
  ERR_FORBIDDEN: 'Tài khoản này không có quyền quản trị.',
  ERR_DUPLICATE_GUEST: 'Mã khách hoặc token bị trùng, vui lòng thử lại.',
  ERR_INVALID_GUEST: 'Thông tin khách chưa hợp lệ (tên, nhóm hoặc số người).',
  ERR_NOT_FOUND: 'Không tìm thấy khách này (có thể đã bị xoá ở thiết bị khác). Hãy tải lại danh sách.',
  ERR_HAS_RSVP: 'Khách này đã có phản hồi RSVP nên chưa được xoá.',
};

function friendlyError(status: number, body: unknown): AdminError {
  const b = (body ?? {}) as { message?: string; code?: string; error_description?: string; msg?: string; error_code?: string };
  const text = [b.message, b.msg, b.error_description].filter((x): x is string => typeof x === 'string').join(' ');
  for (const [code, message] of Object.entries(ERROR_MESSAGES)) {
    if (text.includes(code)) return new AdminError(message, code);
  }
  if (b.error_code === 'invalid_credentials' || /invalid login credentials/i.test(text)) {
    return new AdminError('Email hoặc mật khẩu không đúng.', 'ERR_LOGIN');
  }
  if (b.code === 'PGRST202' || b.code === '42883' || b.code === 'PGRST205' || b.code === '42P01' || b.code === '42703') {
    return new AdminError('Cơ sở dữ liệu chưa có phần quản lý khách. Hãy chạy file supabase/migrations/0002_guest_manager.sql trong SQL Editor.', 'ERR_MIGRATION');
  }
  if (b.code === '42501' || status === 403) {
    return new AdminError('Không có quyền truy cập dữ liệu. Kiểm tra tài khoản đã được thêm vào bảng admins và đã chạy migration 0002.', 'ERR_PERMISSION');
  }
  if (status === 401) return new AdminError('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.', 'ERR_SESSION');
  if (status === 429) return new AdminError('Thao tác quá nhanh, vui lòng thử lại sau ít giây.', 'ERR_RATE');
  return new AdminError('Có lỗi xảy ra, vui lòng thử lại.', 'ERR_UNKNOWN');
}

type GuestRow = {
  id: string;
  token: string;
  display_name: string;
  internal_name: string | null;
  salutation: string | null;
  guest_group: GuestGroup;
  max_attendees: number;
  custom_message: string | null;
  hero_message: string | null;
  display_suffix: string | null;
  pronoun: string | null;
  notes: string | null;
  invite_message: string | null;
  invited_in_person: boolean;
  online_sent: boolean;
  created_at: string;
  guest_events?: Array<{ event_id: string }> | null;
  rsvps?: RsvpRow | RsvpRow[] | null;
};
type RsvpRow = { status: 'attending' | 'declined'; attendee_count: number; note: string | null; updated_at: string };

const GUEST_COLUMNS =
  'id,token,display_name,internal_name,salutation,guest_group,max_attendees,custom_message,hero_message,display_suffix,pronoun,notes,invite_message,invited_in_person,online_sent,created_at,guest_events(event_id),rsvps(status,attendee_count,note,updated_at)';

const orUndefined = (v: string | null | undefined): string | undefined => (v ? v : undefined);

export function rowToGuest(row: GuestRow): AdminGuest {
  // PostgREST trả object (quan hệ 1-1) hoặc mảng tuỳ cấu hình; chấp nhận cả hai
  const rsvpRow = Array.isArray(row.rsvps) ? row.rsvps[0] : row.rsvps;
  const rsvp: AdminRsvp | null = rsvpRow
    ? { status: rsvpRow.status, attendeeCount: rsvpRow.attendee_count, note: orUndefined(rsvpRow.note), updatedAt: rsvpRow.updated_at }
    : null;
  return {
    id: row.id,
    token: row.token,
    displayName: row.display_name,
    internalName: orUndefined(row.internal_name),
    salutation: orUndefined(row.salutation),
    guestGroup: row.guest_group,
    maxAttendees: row.max_attendees,
    customMessage: orUndefined(row.custom_message),
    heroMessage: orUndefined(row.hero_message),
    displaySuffix: orUndefined(row.display_suffix),
    pronoun: orUndefined(row.pronoun),
    notes: orUndefined(row.notes),
    inviteMessage: orUndefined(row.invite_message),
    invitedInPerson: row.invited_in_person,
    onlineSent: row.online_sent,
    createdAt: row.created_at,
    eventIds: (row.guest_events ?? []).map((e) => e.event_id).sort(),
    rsvp,
  };
}

type WishRow = {
  id: string;
  name: string;
  message: string;
  status: WishStatus;
  created_at: string;
  guests?: { display_name: string } | Array<{ display_name: string }> | null;
};

export function rowToWish(row: WishRow): AdminWish {
  const guest = Array.isArray(row.guests) ? row.guests[0] : row.guests;
  return { id: row.id, name: row.name, message: row.message, status: row.status, createdAt: row.created_at, guestName: guest?.display_name || undefined };
}

const WISH_PERMISSION_HINT = 'Chưa có quyền quản lý lời chúc. Hãy chạy file supabase/migrations/0003_wish_moderation.sql trong SQL Editor.';

export const TEMPLATE_KEY = 'invite_template';

export type GuestFlag = 'invited_in_person' | 'online_sent';

export function createAdminApi(baseUrl: string, anonKey: string, store: SessionStore, fetchImpl: typeof fetch = (...a) => fetch(...a), now: () => number = () => Date.now()) {
  const base = baseUrl.replace(/\/+$/, '');
  let refreshing: Promise<Session> | null = null;

  async function send(path: string, init: RequestInit & { token?: string | null }): Promise<{ status: number; body: unknown }> {
    const { token, headers, ...rest } = init;
    let response: Response;
    try {
      response = await fetchImpl(`${base}${path}`, {
        ...rest,
        headers: { apikey: anonKey, 'Content-Type': 'application/json', Authorization: `Bearer ${token ?? anonKey}`, ...(headers as Record<string, string>) },
      });
    } catch {
      throw new AdminError('Không kết nối được máy chủ. Kiểm tra mạng và thử lại.', 'ERR_NETWORK');
    }
    const body: unknown = response.status === 204 ? null : await response.json().catch(() => null);
    if (!response.ok) throw friendlyError(response.status, body);
    return { status: response.status, body };
  }

  function toSession(body: unknown, fallbackEmail = ''): Session {
    const b = body as { access_token?: string; refresh_token?: string; expires_in?: number; expires_at?: number; user?: { email?: string } };
    if (!b?.access_token || !b.refresh_token) throw new AdminError('Phản hồi đăng nhập không hợp lệ.', 'ERR_LOGIN');
    return {
      accessToken: b.access_token,
      refreshToken: b.refresh_token,
      expiresAt: b.expires_at ?? Math.floor(now() / 1000) + (b.expires_in ?? 3600),
      email: b.user?.email ?? fallbackEmail,
    };
  }

  async function refreshSession(): Promise<Session> {
    const current = store.load();
    if (!current) throw new AdminError('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.', 'ERR_SESSION');
    refreshing ??= (async () => {
      try {
        const { body } = await send('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: JSON.stringify({ refresh_token: current.refreshToken }) });
        const next = toSession(body, current.email);
        store.save(next);
        return next;
      } catch (e) {
        if (e instanceof AdminError && e.code !== 'ERR_NETWORK') store.save(null);
        throw e instanceof AdminError && e.code !== 'ERR_NETWORK' ? new AdminError('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.', 'ERR_SESSION') : e;
      } finally {
        refreshing = null;
      }
    })();
    return refreshing;
  }

  async function validSession(): Promise<Session> {
    const s = store.load();
    if (!s) throw new AdminError('Bạn chưa đăng nhập.', 'ERR_SESSION');
    return s.expiresAt - Math.floor(now() / 1000) < 60 ? refreshSession() : s;
  }

  /** Gọi API bằng token của admin; nếu bị 401 thì làm mới token một lần rồi thử lại. */
  async function authed(path: string, init: RequestInit = {}): Promise<{ status: number; body: unknown }> {
    const session = await validSession();
    try {
      return await send(path, { ...init, token: session.accessToken });
    } catch (e) {
      if (e instanceof AdminError && e.code === 'ERR_SESSION') {
        const next = await refreshSession();
        return send(path, { ...init, token: next.accessToken });
      }
      throw e;
    }
  }

  const rpc = async <T>(fn: string, args: Record<string, unknown>) => (await authed(`/rest/v1/rpc/${fn}`, { method: 'POST', body: JSON.stringify(args) })).body as T;

  return {
    getSession: () => store.load(),

    async signIn(email: string, password: string): Promise<Session> {
      const { body } = await send('/auth/v1/token?grant_type=password', { method: 'POST', body: JSON.stringify({ email: email.trim(), password }) });
      const session = toSession(body, email.trim());
      store.save(session);
      return session;
    },

    async signOut(): Promise<void> {
      const s = store.load();
      store.save(null);
      if (s) await send('/auth/v1/logout', { method: 'POST', token: s.accessToken }).catch(() => undefined);
    },

    /** Tài khoản đã đăng nhập có nằm trong bảng `admins` không (hàm is_admin của migration 0001). */
    async isAdmin(): Promise<boolean> {
      return (await rpc<boolean>('is_admin', {})) === true;
    },

    async listGuests(): Promise<AdminGuest[]> {
      const { body } = await authed(`/rest/v1/guests?select=${encodeURIComponent(GUEST_COLUMNS)}&order=created_at.desc&limit=5000`, { method: 'GET' });
      return ((body as GuestRow[] | null) ?? []).map(rowToGuest);
    },

    /** Tạo khách mới: id + token được sinh ở trình duyệt theo đúng cơ chế hiện có (token ngẫu nhiên 12 ký tự). */
    async createGuest(id: string, fields: Record<string, string | number>, eventIds: string[]): Promise<{ id: string; token: string }> {
      const token = generateToken();
      await rpc('admin_create_guest', { p_id: id, p_token: token, p_fields: { ...fields, invited_in_person: false, online_sent: false }, p_event_ids: eventIds });
      return { id, token };
    },

    /** Sửa thông tin khách. Không bao giờ đổi id/token nên link đã phát hành giữ nguyên. */
    async updateGuest(id: string, fields: Record<string, string | number>, eventIds: string[]): Promise<void> {
      await rpc('admin_update_guest', { p_id: id, p_fields: fields, p_event_ids: eventIds });
    },

    async deleteGuest(id: string, force: boolean): Promise<void> {
      await rpc('admin_delete_guest', { p_id: id, p_force: force });
    },

    /** Bật/tắt "đã mời trực tiếp" hoặc "đã gửi thiệp online". Kiểm tra thật sự có dòng được cập nhật (RLS chặn thì không báo lỗi mà trả 0 dòng). */
    async setFlag(id: string, flag: GuestFlag, value: boolean): Promise<void> {
      const { body } = await authed(`/rest/v1/guests?id=eq.${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify({ [flag]: value }),
      });
      if (!Array.isArray(body) || body.length !== 1) throw new AdminError('Không cập nhật được trạng thái (khách không tồn tại hoặc không đủ quyền).', 'ERR_NOT_FOUND');
    },

    /** Lưu mẫu tin nhắn riêng của một khách; null = quay về mẫu mặc định. */
    async setGuestMessage(id: string, message: string | null): Promise<void> {
      const { body } = await authed(`/rest/v1/guests?id=eq.${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify({ invite_message: message && message.trim() ? message : null }),
      });
      if (!Array.isArray(body) || body.length !== 1) throw new AdminError('Không lưu được tin nhắn (khách không tồn tại hoặc không đủ quyền).', 'ERR_NOT_FOUND');
    },

    /** Mọi lời chúc (mới nhất trước) kèm tên khách nếu gửi từ link cá nhân. Cần migration 0003. */
    async listWishes(): Promise<AdminWish[]> {
      try {
        const { body } = await authed('/rest/v1/guestbook_entries?select=id,name,message,status,created_at,guests(display_name)&order=created_at.desc&limit=500', { method: 'GET' });
        return ((body as WishRow[] | null) ?? []).map(rowToWish);
      } catch (e) {
        if (e instanceof AdminError && (e.code === 'ERR_PERMISSION' || e.code === 'ERR_MIGRATION')) throw new AdminError(WISH_PERMISSION_HINT, 'ERR_WISH_MIGRATION');
        throw e;
      }
    },

    /** Duyệt / từ chối / chuyển lại chờ duyệt. Kiểm tra thật sự có đúng 1 dòng được đổi (RLS chặn thì trả 0 dòng, không báo lỗi). */
    async setWishStatus(id: string, status: WishStatus): Promise<void> {
      try {
        const { body } = await authed(`/rest/v1/guestbook_entries?id=eq.${encodeURIComponent(id)}`, {
          method: 'PATCH',
          headers: { Prefer: 'return=representation' },
          body: JSON.stringify({ status }),
        });
        if (!Array.isArray(body) || body.length !== 1) throw new AdminError('Không cập nhật được lời chúc (đã bị xoá hoặc không đủ quyền). Hãy tải lại.', 'ERR_NOT_FOUND');
      } catch (e) {
        if (e instanceof AdminError && e.code === 'ERR_PERMISSION') throw new AdminError(WISH_PERMISSION_HINT, 'ERR_WISH_MIGRATION');
        throw e;
      }
    },

    async deleteWish(id: string): Promise<void> {
      try {
        const { body } = await authed(`/rest/v1/guestbook_entries?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE', headers: { Prefer: 'return=representation' } });
        if (!Array.isArray(body) || body.length !== 1) throw new AdminError('Không xoá được lời chúc (đã bị xoá hoặc không đủ quyền). Hãy tải lại.', 'ERR_NOT_FOUND');
      } catch (e) {
        if (e instanceof AdminError && e.code === 'ERR_PERMISSION') throw new AdminError(WISH_PERMISSION_HINT, 'ERR_WISH_MIGRATION');
        throw e;
      }
    },

    async getDefaultTemplate(): Promise<string | null> {
      const { body } = await authed(`/rest/v1/admin_settings?select=value&key=eq.${TEMPLATE_KEY}`, { method: 'GET' });
      const rows = body as Array<{ value: string }> | null;
      return rows && rows[0] ? rows[0].value : null;
    },

    async saveDefaultTemplate(value: string): Promise<void> {
      await authed('/rest/v1/admin_settings?on_conflict=key', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify([{ key: TEMPLATE_KEY, value, updated_at: new Date(now()).toISOString() }]),
      });
    },
  };
}

export type AdminApi = ReturnType<typeof createAdminApi>;

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const adminConfigured = Boolean(url && anonKey);
export const adminApi: AdminApi | null = url && anonKey ? createAdminApi(url, anonKey, browserSessionStore()) : null;
