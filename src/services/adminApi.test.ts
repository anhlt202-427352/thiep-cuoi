import { describe, expect, it } from 'vitest';
import { AdminError, createAdminApi, rowToGuest, type Session, type SessionStore } from './adminApi';

interface Call {
  url: string;
  method: string;
  headers: Record<string, string>;
  body: unknown;
}

function setup(handler: (call: Call) => { status?: number; body?: unknown }, initial: Session | null = null, nowSec = 1_000_000) {
  let session = initial;
  const store: SessionStore = { load: () => session, save: (s) => (session = s) };
  const calls: Call[] = [];
  const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const call: Call = {
      url: String(input),
      method: init?.method ?? 'GET',
      headers: (init?.headers ?? {}) as Record<string, string>,
      body: init?.body ? JSON.parse(String(init.body)) : undefined,
    };
    calls.push(call);
    const { status = 200, body = null } = handler(call);
    return new Response(status === 204 ? null : JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  }) as typeof fetch;
  const api = createAdminApi('https://abc.supabase.co/', 'ANON', store, fetchImpl, () => nowSec * 1000);
  return { api, calls, getSession: () => session };
}

const valid: Session = { accessToken: 'AT1', refreshToken: 'RT1', expiresAt: 1_000_000 + 3600, email: 'a@x.vn' };

describe('đăng nhập', () => {
  it('đăng nhập bằng email/mật khẩu và lưu phiên', async () => {
    const { api, calls, getSession } = setup(() => ({ body: { access_token: 'AT', refresh_token: 'RT', expires_in: 3600, user: { email: 'a@x.vn' } } }));
    const s = await api.signIn(' a@x.vn ', 'pw');
    expect(calls[0].url).toBe('https://abc.supabase.co/auth/v1/token?grant_type=password');
    expect(calls[0].body).toEqual({ email: 'a@x.vn', password: 'pw' });
    expect(calls[0].headers.apikey).toBe('ANON');
    expect(s.accessToken).toBe('AT');
    expect(getSession()?.refreshToken).toBe('RT');
    expect(getSession()?.expiresAt).toBe(1_003_600);
  });
  it('sai mật khẩu → thông báo tiếng Việt, không lưu phiên', async () => {
    const { api, getSession } = setup(() => ({ status: 400, body: { code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials' } }));
    await expect(api.signIn('a@x.vn', 'sai')).rejects.toMatchObject({ code: 'ERR_LOGIN', message: 'Email hoặc mật khẩu không đúng.' });
    expect(getSession()).toBeNull();
  });
  it('đăng xuất xoá phiên ngay cả khi gọi máy chủ lỗi', async () => {
    const { api, getSession } = setup(() => ({ status: 500, body: {} }), valid);
    await api.signOut();
    expect(getSession()).toBeNull();
  });
});

describe('gọi API bằng token của admin', () => {
  it('chưa đăng nhập → báo lỗi phiên, không gọi mạng', async () => {
    const { api, calls } = setup(() => ({ body: [] }));
    await expect(api.listGuests()).rejects.toMatchObject({ code: 'ERR_SESSION' });
    expect(calls).toHaveLength(0);
  });
  it('gửi Bearer token của admin (không phải anon key) khi đọc danh sách', async () => {
    const { api, calls } = setup(() => ({ body: [] }), valid);
    await api.listGuests();
    expect(calls[0].headers.Authorization).toBe('Bearer AT1');
    expect(calls[0].url).toContain('/rest/v1/guests?select=');
    expect(calls[0].url).toContain('guest_events');
  });
  it('token sắp hết hạn thì làm mới trước khi gọi', async () => {
    const soon: Session = { ...valid, expiresAt: 1_000_000 + 10 };
    const { api, calls, getSession } = setup((c) => (c.url.includes('refresh_token') ? { body: { access_token: 'AT2', refresh_token: 'RT2', expires_in: 3600 } } : { body: [] }), soon);
    await api.listGuests();
    expect(calls[0].url).toContain('grant_type=refresh_token');
    expect(calls[0].body).toEqual({ refresh_token: 'RT1' });
    expect(calls[1].headers.Authorization).toBe('Bearer AT2');
    expect(getSession()?.refreshToken).toBe('RT2');
  });
  it('bị 401 thì làm mới một lần rồi thử lại', async () => {
    let first = true;
    const { api, calls } = setup((c) => {
      if (c.url.includes('refresh_token')) return { body: { access_token: 'AT2', refresh_token: 'RT2', expires_in: 3600 } };
      if (first) {
        first = false;
        return { status: 401, body: { message: 'JWT expired' } };
      }
      return { body: [] };
    }, valid);
    await expect(api.listGuests()).resolves.toEqual([]);
    expect(calls).toHaveLength(3);
    expect(calls[0].headers.Authorization).toBe('Bearer AT1');
    expect(calls[1].url).toContain('grant_type=refresh_token');
    expect(calls[2].headers.Authorization).toBe('Bearer AT2');
  });
  it('làm mới thất bại → xoá phiên và yêu cầu đăng nhập lại', async () => {
    const soon: Session = { ...valid, expiresAt: 1_000_000 };
    const { api, getSession } = setup(() => ({ status: 400, body: { error_description: 'Invalid Refresh Token' } }), soon);
    await expect(api.listGuests()).rejects.toMatchObject({ code: 'ERR_SESSION' });
    expect(getSession()).toBeNull();
  });
  it('mất mạng → thông báo kết nối và không xoá phiên', async () => {
    const store: SessionStore = { load: () => valid, save: () => undefined };
    const api = createAdminApi('https://abc.supabase.co', 'ANON', store, (async () => {
      throw new TypeError('Failed to fetch');
    }) as typeof fetch, () => 1_000_000_000);
    await expect(api.listGuests()).rejects.toMatchObject({ code: 'ERR_NETWORK' });
  });
});

describe('thao tác khách', () => {
  it('isAdmin gọi hàm is_admin', async () => {
    const { api, calls } = setup(() => ({ body: true }), valid);
    expect(await api.isAdmin()).toBe(true);
    expect(calls[0].url).toBe('https://abc.supabase.co/rest/v1/rpc/is_admin');
  });
  it('tạo khách: sinh token ngẫu nhiên ở trình duyệt, cờ mặc định false, không gửi invite_message', async () => {
    const { api, calls } = setup(() => ({ body: { id: 'kh-1', token: 'x' } }), valid);
    const res = await api.createGuest('kh-1', { display_name: 'Anh Minh', guest_group: 'groom', max_attendees: 2 }, ['ceremony']);
    expect(res.token).toMatch(/^[A-Za-z0-9_-]{12}$/);
    const body = calls[0].body as { p_id: string; p_token: string; p_fields: Record<string, unknown>; p_event_ids: string[] };
    expect(calls[0].url).toContain('/rpc/admin_create_guest');
    expect(body.p_token).toBe(res.token);
    expect(body.p_fields).toMatchObject({ invited_in_person: false, online_sent: false });
    expect(body.p_event_ids).toEqual(['ceremony']);
  });
  it('sửa khách KHÔNG gửi token (link giữ nguyên)', async () => {
    const { api, calls } = setup(() => ({ body: { id: 'kh-1' } }), valid);
    await api.updateGuest('kh-1', { display_name: 'Tên mới', guest_group: 'groom', max_attendees: 2 }, ['ceremony']);
    expect(Object.keys(calls[0].body as object).sort()).toEqual(['p_event_ids', 'p_fields', 'p_id']);
  });
  it('xoá khách: mặc định không ép, báo rõ khi khách đã có RSVP', async () => {
    const { api, calls } = setup(() => ({ status: 400, body: { code: 'P0001', message: 'ERR_HAS_RSVP' } }), valid);
    await expect(api.deleteGuest('kh-1', false)).rejects.toMatchObject({ code: 'ERR_HAS_RSVP' });
    expect(calls[0].body).toEqual({ p_id: 'kh-1', p_force: false });
  });
  it('bật/tắt trạng thái gọi PATCH đúng cột và kiểm tra có dòng được cập nhật', async () => {
    const { api, calls } = setup(() => ({ body: [{ id: 'kh-1' }] }), valid);
    await api.setFlag('kh-1', 'online_sent', true);
    expect(calls[0].method).toBe('PATCH');
    expect(calls[0].url).toContain('/rest/v1/guests?id=eq.kh-1');
    expect(calls[0].body).toEqual({ online_sent: true });
  });
  it('PATCH không trúng dòng nào (bị RLS chặn / khách đã xoá) → báo lỗi thay vì im lặng', async () => {
    const { api } = setup(() => ({ body: [] }), valid);
    await expect(api.setFlag('kh-1', 'invited_in_person', true)).rejects.toBeInstanceOf(AdminError);
    await expect(api.setGuestMessage('kh-1', 'x')).rejects.toBeInstanceOf(AdminError);
  });
  it('lưu tin nhắn riêng; chuỗi trống nghĩa là quay về mẫu mặc định (null)', async () => {
    const { api, calls } = setup(() => ({ body: [{ id: 'kh-1' }] }), valid);
    await api.setGuestMessage('kh-1', '   ');
    expect(calls[0].body).toEqual({ invite_message: null });
    await api.setGuestMessage('kh-1', 'Chào {{guest_name}}');
    expect(calls[1].body).toEqual({ invite_message: 'Chào {{guest_name}}' });
  });
  it('mẫu mặc định: đọc và lưu (upsert theo key)', async () => {
    const { api, calls } = setup((c) => (c.method === 'GET' ? { body: [{ value: 'Mẫu' }] } : { status: 204 }), valid);
    expect(await api.getDefaultTemplate()).toBe('Mẫu');
    await api.saveDefaultTemplate('Mẫu mới');
    expect(calls[1].url).toContain('/rest/v1/admin_settings?on_conflict=key');
    expect((calls[1].body as Array<{ key: string; value: string }>)[0]).toMatchObject({ key: 'invite_template', value: 'Mẫu mới' });
  });
  it('chưa chạy migration → hướng dẫn chạy file 0002', async () => {
    const { api } = setup(() => ({ status: 404, body: { code: 'PGRST202', message: 'Could not find the function' } }), valid);
    await expect(api.deleteGuest('a', false)).rejects.toMatchObject({ code: 'ERR_MIGRATION' });
  });
});

describe('chuyển dòng CSDL thành khách', () => {
  const row = {
    id: 'kh-1',
    token: 'tok',
    display_name: 'Anh Minh',
    internal_name: null,
    salutation: null,
    guest_group: 'groom' as const,
    max_attendees: 2,
    custom_message: null,
    hero_message: null,
    display_suffix: null,
    pronoun: 'anh',
    notes: 'Bạn cấp 3',
    invite_message: null,
    invited_in_person: true,
    online_sent: false,
    created_at: '2026-12-01T00:00:00Z',
    guest_events: [{ event_id: 'welcome-guests' }, { event_id: 'ceremony' }],
  };
  it('RSVP dạng object hoặc mảng đều đọc được; null → undefined', () => {
    const asObject = rowToGuest({ ...row, rsvps: { status: 'attending', attendee_count: 2, note: null, updated_at: 't' } });
    const asArray = rowToGuest({ ...row, rsvps: [{ status: 'declined', attendee_count: 0, note: 'Rất tiếc', updated_at: 't' }] });
    expect(asObject.rsvp).toEqual({ status: 'attending', attendeeCount: 2, note: undefined, updatedAt: 't' });
    expect(asArray.rsvp?.note).toBe('Rất tiếc');
    expect(rowToGuest({ ...row, rsvps: null }).rsvp).toBeNull();
    expect(asObject.internalName).toBeUndefined();
    expect(asObject.eventIds).toEqual(['ceremony', 'welcome-guests']);
    expect(asObject.invitedInPerson).toBe(true);
  });
});

describe('duyệt lời chúc', () => {
  const row = { id: 'w1', name: 'Anh A', message: 'Chúc mừng!', status: 'pending', created_at: '2026-12-01T10:00:00Z', guests: { display_name: 'Anh Minh' } };

  it('đọc lời chúc kèm tên khách (object hoặc mảng, hoặc không có)', async () => {
    const { api, calls } = setup(() => ({ body: [row, { ...row, id: 'w2', guests: [{ display_name: 'Chị B' }] }, { ...row, id: 'w3', guests: null }] }), valid);
    const list = await api.listWishes();
    expect(calls[0].url).toContain('/rest/v1/guestbook_entries?select=');
    expect(calls[0].headers.Authorization).toBe('Bearer AT1');
    expect(list.map((w) => w.guestName)).toEqual(['Anh Minh', 'Chị B', undefined]);
    expect(list[0]).toMatchObject({ id: 'w1', status: 'pending', createdAt: '2026-12-01T10:00:00Z' });
  });
  it('duyệt: PATCH chỉ gửi cột status và kiểm tra có đúng một dòng được đổi', async () => {
    const { api, calls } = setup(() => ({ body: [{ id: 'w1' }] }), valid);
    await api.setWishStatus('w1', 'approved');
    expect(calls[0].method).toBe('PATCH');
    expect(calls[0].url).toContain('guestbook_entries?id=eq.w1');
    expect(calls[0].body).toEqual({ status: 'approved' });
    const none = setup(() => ({ body: [] }), valid);
    await expect(none.api.setWishStatus('w1', 'approved')).rejects.toMatchObject({ code: 'ERR_NOT_FOUND' });
  });
  it('xoá: DELETE đúng dòng; 0 dòng bị xoá thì báo lỗi', async () => {
    const { api, calls } = setup(() => ({ body: [{ id: 'w1' }] }), valid);
    await api.deleteWish('w1');
    expect(calls[0].method).toBe('DELETE');
    await expect(setup(() => ({ body: [] }), valid).api.deleteWish('w1')).rejects.toMatchObject({ code: 'ERR_NOT_FOUND' });
  });
  it('chưa chạy migration 0003 (thiếu quyền bảng) → hướng dẫn chạy file 0003', async () => {
    const { api } = setup(() => ({ status: 403, body: { code: '42501', message: 'permission denied for table guestbook_entries' } }), valid);
    await expect(api.listWishes()).rejects.toMatchObject({ code: 'ERR_WISH_MIGRATION', message: expect.stringContaining('0003_wish_moderation.sql') });
    await expect(api.setWishStatus('w1', 'approved')).rejects.toMatchObject({ code: 'ERR_WISH_MIGRATION' });
  });
});
