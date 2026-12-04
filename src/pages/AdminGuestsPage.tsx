import { FileUp, LogOut, MessageSquareText, Plus, RefreshCw, ShieldAlert, TriangleAlert } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AdminLogin } from '../components/admin/AdminLogin';
import { GuestForm } from '../components/admin/GuestForm';
import { GuestList } from '../components/admin/GuestList';
import { ImportPanel, type ImportOutcome } from '../components/admin/ImportPanel';
import { TemplatePanel } from '../components/admin/TemplatePanel';
import { WishesPanel } from '../components/admin/WishesPanel';
import { ConfirmDialog, Modal, Toast, type ToastState } from '../components/admin/adminUi';
import { wedding } from '../config/wedding';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { copyText } from '../lib/clipboard';
import type { ImportRow } from '../lib/guestImport';
import { countWishes, type AdminWish, type WishStatus } from '../lib/wishAdmin';
import {
  DEFAULT_FILTERS,
  DEFAULT_TEMPLATE,
  GROUP_LABEL,
  RSVP_LABEL,
  buildMessage,
  computeStats,
  defaultEventIds,
  emptyForm,
  filterGuests,
  formFromGuest,
  formToFields,
  invitationUrl,
  isLocalBaseUrl,
  newGuestId,
  resolveBaseUrl,
  sortGuests,
  type AdminGuest,
  type GuestFilters,
  type GuestForm as GuestFormValues,
  type SortKey,
} from '../lib/guestAdmin';
import { AdminError, adminApi, type AdminApi } from '../services/adminApi';
import type { GuestGroup } from '../types';

/** Trang quản lý khách mời `/admin/guests`. Quyền thật nằm ở Supabase RLS; trang này chỉ là giao diện. */
export function AdminGuestsPage() {
  useDocumentMeta('Guest Manager', true);
  if (!adminApi) {
    return (
      <main className="mx-auto flex min-h-svh max-w-md flex-col justify-center px-6 py-12">
        <ShieldAlert className="h-9 w-9 text-wine" aria-hidden="true" />
        <h1 className="mt-4 text-3xl">Chưa cấu hình Supabase</h1>
        <p className="mt-3 text-ink-soft">Cần khai báo VITE_SUPABASE_URL và VITE_SUPABASE_ANON_KEY (xem README) để dùng trang quản lý.</p>
      </main>
    );
  }
  return <Gate api={adminApi} />;
}

type Auth = 'checking' | 'login' | 'forbidden' | 'error' | 'ready';

function Gate({ api }: { api: AdminApi }) {
  const [auth, setAuth] = useState<Auth>(api.getSession() ? 'checking' : 'login');
  const [message, setMessage] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!api.getSession()) return;
    let cancelled = false;
    api
      .isAdmin()
      .then((ok) => !cancelled && setAuth(ok ? 'ready' : 'forbidden'))
      .catch((e: unknown) => {
        if (cancelled) return;
        if (e instanceof AdminError && e.code === 'ERR_SESSION') {
          setMessage('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.');
          setAuth('login');
        } else {
          setMessage(e instanceof Error ? e.message : 'Có lỗi xảy ra.');
          setAuth('error');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [api, attempt]);

  async function signIn(email: string, password: string) {
    setMessage('');
    try {
      await api.signIn(email, password);
      setAuth((await api.isAdmin()) ? 'ready' : 'forbidden');
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Đăng nhập không thành công.');
      setAuth('login');
    }
  }

  const signOut = useCallback(async () => {
    await api.signOut();
    setMessage('');
    setAuth('login');
  }, [api]);

  if (auth === 'checking') return <main className="flex min-h-svh items-center justify-center text-ink-soft" role="status">Đang kiểm tra phiên đăng nhập…</main>;
  if (auth === 'login') return <AdminLogin onSubmit={signIn} error={message} />;
  if (auth === 'forbidden' || auth === 'error') {
    return (
      <main className="mx-auto flex min-h-svh max-w-md flex-col justify-center px-6 py-12">
        <ShieldAlert className="h-9 w-9 text-wine" aria-hidden="true" />
        <h1 className="mt-4 text-3xl">{auth === 'forbidden' ? 'Tài khoản chưa được cấp quyền' : 'Không kiểm tra được quyền'}</h1>
        <p className="mt-3 text-ink-soft">
          {auth === 'forbidden'
            ? 'Tài khoản này đã đăng nhập nhưng không nằm trong danh sách quản trị (bảng admins). Hãy thêm tài khoản vào bảng admins trong Supabase theo README.'
            : message}
        </p>
        <div className="mt-6 flex gap-3">
          {auth === 'error' && <button type="button" className="btn btn-primary" onClick={() => { setAuth('checking'); setAttempt((a) => a + 1); }}>Thử lại</button>}
          <button type="button" className="btn btn-ghost" onClick={() => void signOut()}>Đăng xuất</button>
        </div>
      </main>
    );
  }
  return <GuestManager api={api} email={api.getSession()?.email ?? ''} onSignOut={signOut} />;
}

type Dialog =
  | { kind: 'create' }
  | { kind: 'edit'; guest: AdminGuest }
  | { kind: 'delete'; guest: AdminGuest }
  | { kind: 'template' }
  | { kind: 'import' }
  | { kind: 'created'; guest: AdminGuest }
  | null;

const selectClass = 'field !min-h-10 !py-1.5 !text-sm';

function GuestManager({ api, email, onSignOut }: { api: AdminApi; email: string; onSignOut: () => Promise<void> }) {
  const [guests, setGuests] = useState<AdminGuest[] | null>(null);
  const [loadError, setLoadError] = useState('');
  const [defaultTemplate, setDefaultTemplate] = useState(DEFAULT_TEMPLATE);
  const [filters, setFilters] = useState<GuestFilters>(DEFAULT_FILTERS);
  const [sort, setSort] = useState<SortKey>('newest');
  const [dialog, setDialog] = useState<Dialog>(null);
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());
  const [toast, setToast] = useState<ToastState | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [view, setView] = useState<'guests' | 'wishes'>('guests');
  const [wishes, setWishes] = useState<AdminWish[] | null>(null);
  const [wishError, setWishError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const lastLoad = useRef(0);
  const dialogOpen = useRef(false);
  useEffect(() => {
    dialogOpen.current = dialog !== null;
  }, [dialog]);

  const baseUrl = useMemo(() => resolveBaseUrl(wedding, import.meta.env.VITE_SITE_URL as string | undefined, window.location.origin), []);
  const ctx = useMemo(() => ({ baseUrl, events: wedding.events }), [baseUrl]);

  const notify = useCallback((kind: ToastState['kind'], text: string) => {
    clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), kind, text });
    toastTimer.current = setTimeout(() => setToast(null), kind === 'error' ? 5000 : 2500);
  }, []);
  useEffect(() => () => clearTimeout(toastTimer.current), []);

  const handleError = useCallback(
    (e: unknown) => {
      if (e instanceof AdminError && e.code === 'ERR_SESSION') {
        void onSignOut();
        return;
      }
      notify('error', e instanceof Error ? e.message : 'Có lỗi xảy ra, vui lòng thử lại.');
    },
    [notify, onSignOut],
  );

  /** Tải lời chúc riêng, để lỗi (vd. chưa chạy migration 0003) không làm hỏng danh sách khách. */
  const loadWishes = useCallback(async () => {
    try {
      setWishes(await api.listWishes());
      setWishError('');
    } catch (e) {
      if (e instanceof AdminError && e.code === 'ERR_SESSION') void onSignOut();
      else setWishError(e instanceof Error ? e.message : 'Không tải được lời chúc.');
    }
  }, [api, onSignOut]);

  /** Tải lại danh sách (gọi từ nút bấm / khi quay lại tab). `silent` = không hiện vòng quay và không báo lỗi. */
  const load = useCallback(
    async (silent = false) => {
      if (!silent) setRefreshing(true);
      try {
        const [list, template] = await Promise.all([api.listGuests(), api.getDefaultTemplate()]);
        setGuests(list);
        if (template) setDefaultTemplate(template);
        setLoadError('');
        lastLoad.current = Date.now();
        void loadWishes();
      } catch (e) {
        if (e instanceof AdminError && e.code === 'ERR_SESSION') void onSignOut();
        else if (!silent) setLoadError(e instanceof Error ? e.message : 'Không tải được danh sách.');
      } finally {
        setRefreshing(false);
      }
    },
    [api, onSignOut, loadWishes],
  );

  // Lần tải đầu tiên khi mở trang
  useEffect(() => {
    let cancelled = false;
    Promise.all([api.listGuests(), api.getDefaultTemplate()])
      .then(([list, template]) => {
        if (cancelled) return;
        setGuests(list);
        if (template) setDefaultTemplate(template);
        lastLoad.current = Date.now();
        api.listWishes().then(
          (w) => !cancelled && setWishes(w),
          (e: unknown) => {
            if (cancelled) return;
            if (e instanceof AdminError && e.code === 'ERR_SESSION') void onSignOut();
            else setWishError(e instanceof Error ? e.message : 'Không tải được lời chúc.');
          },
        );
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        if (e instanceof AdminError && e.code === 'ERR_SESSION') void onSignOut();
        else setLoadError(e instanceof Error ? e.message : 'Không tải được danh sách.');
      });
    return () => {
      cancelled = true;
    };
  }, [api, onSignOut]);

  // Đồng bộ giữa các thiết bị: quay lại tab/ứng dụng thì tự tải lại (nếu không đang mở hộp thoại)
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible' && !dialogOpen.current && Date.now() - lastLoad.current > 10_000) void load(true);
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
    };
  }, [load]);

  const all = useMemo(() => guests ?? [], [guests]);
  const stats = useMemo(() => computeStats(all), [all]);
  const pendingWishes = useMemo(() => countWishes(wishes ?? []).pending, [wishes]);
  const visible = useMemo(() => sortGuests(filterGuests(all, filters), sort), [all, filters, sort]);
  const filtering = JSON.stringify(filters) !== JSON.stringify(DEFAULT_FILTERS);

  const messageFor = (g: AdminGuest) => buildMessage(g, defaultTemplate, ctx);
  const toggleExpanded = (id: string) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  async function copyMessage(g: AdminGuest) {
    const ok = await copyText(messageFor(g));
    if (ok) notify('ok', `Đã copy tin mời cho ${g.displayName}`);
    else {
      setExpanded((prev) => new Set(prev).add(g.id));
      notify('error', 'Trình duyệt không cho copy tự động. Mở phần chi tiết để chép tin nhắn thủ công.');
    }
  }
  async function copyLink(g: AdminGuest) {
    const ok = await copyText(invitationUrl(baseUrl, g.token));
    notify(ok ? 'ok' : 'error', ok ? 'Đã copy link thiệp' : 'Không copy được link, hãy chép thủ công trong phần chi tiết.');
  }
  const preview = (g: AdminGuest) => window.open(`/invite/${g.token}`, '_blank', 'noopener');

  async function toggleFlag(g: AdminGuest, flag: 'invited_in_person' | 'online_sent', value: boolean) {
    const key = flag === 'invited_in_person' ? 'invitedInPerson' : 'onlineSent';
    const apply = (v: boolean) => setGuests((list) => list?.map((x) => (x.id === g.id ? { ...x, [key]: v } : x)) ?? null);
    apply(value); // cập nhật ngay trên màn hình
    try {
      await api.setFlag(g.id, flag, value);
    } catch (e) {
      apply(!value); // hoàn lại nếu lưu thất bại
      handleError(e);
    }
  }

  async function saveMessage(g: AdminGuest, message: string | null) {
    try {
      await api.setGuestMessage(g.id, message);
      setGuests((list) => list?.map((x) => (x.id === g.id ? { ...x, inviteMessage: message?.trim() ? message : undefined } : x)) ?? null);
      notify('ok', message ? 'Đã lưu tin nhắn riêng' : 'Đã dùng lại mẫu mặc định');
    } catch (e) {
      handleError(e);
    }
  }

  async function submitForm(form: GuestFormValues) {
    const fields = formToFields(form);
    if (dialog?.kind === 'edit') {
      await api.updateGuest(dialog.guest.id, fields, form.eventIds);
      notify('ok', 'Đã lưu thay đổi');
      setDialog(null);
      await load(true);
      return;
    }
    const id = newGuestId(all.map((g) => g.id));
    const { token } = await api.createGuest(id, fields, form.eventIds);
    await load(true);
    const created = { ...formAsGuest(form, id, token) };
    setDialog({ kind: 'created', guest: created });
  }

  async function setWishStatus(w: AdminWish, status: WishStatus) {
    const apply = (st: WishStatus) => setWishes((list) => list?.map((x) => (x.id === w.id ? { ...x, status: st } : x)) ?? null);
    apply(status);
    try {
      await api.setWishStatus(w.id, status);
      notify('ok', status === 'approved' ? 'Đã duyệt, lời chúc hiện trên thiệp' : status === 'rejected' ? 'Đã ẩn lời chúc' : 'Đã chuyển lại chờ duyệt');
    } catch (e) {
      apply(w.status);
      handleError(e);
    }
  }

  async function deleteWish(w: AdminWish) {
    try {
      await api.deleteWish(w.id);
      setWishes((list) => list?.filter((x) => x.id !== w.id) ?? null);
      notify('ok', 'Đã xoá lời chúc');
    } catch (e) {
      handleError(e);
      if (e instanceof AdminError && e.code === 'ERR_NOT_FOUND') await loadWishes();
    }
  }

  async function approveAllWishes(list: AdminWish[]) {
    let done = 0;
    for (const w of list) {
      try {
        await api.setWishStatus(w.id, 'approved');
        setWishes((cur) => cur?.map((x) => (x.id === w.id ? { ...x, status: 'approved' } : x)) ?? null);
        done++;
      } catch (e) {
        handleError(e);
        break;
      }
    }
    if (done > 0) notify('ok', `Đã duyệt ${done} lời chúc`);
  }

  async function importGuests(rows: ImportRow[], onProgress: (done: number) => void): Promise<ImportOutcome> {
    const taken = new Set(all.map((g) => g.id));
    const outcome: ImportOutcome = { added: 0, failed: [] };
    for (const [i, row] of rows.entries()) {
      const id = row.id || newGuestId(taken);
      taken.add(id);
      try {
        await api.createGuest(id, formToFields(row.form), row.form.eventIds);
        outcome.added++;
      } catch (e) {
        if (e instanceof AdminError && e.code === 'ERR_SESSION') {
          void onSignOut();
          throw e;
        }
        outcome.failed.push({ line: row.line, name: row.form.displayName, reason: e instanceof Error ? e.message : 'Không rõ lỗi' });
      }
      onProgress(i + 1);
    }
    await load(true);
    return outcome;
  }

  async function confirmDelete() {
    if (dialog?.kind !== 'delete') return;
    const g = dialog.guest;
    setDeleting(true);
    try {
      await api.deleteGuest(g.id, Boolean(g.rsvp));
      setGuests((list) => list?.filter((x) => x.id !== g.id) ?? null);
      setDialog(null);
      notify('ok', `Đã xoá ${g.displayName}`);
    } catch (e) {
      if (e instanceof AdminError && e.code === 'ERR_NOT_FOUND') {
        setDialog(null);
        await load(true);
      }
      handleError(e);
    } finally {
      setDeleting(false);
    }
  }

  const initialForm = (): GuestFormValues => {
    const base = emptyForm(wedding);
    return { ...base, eventIds: defaultEventIds('groom', all, wedding.events) };
  };

  const actions = {
    onCopyMessage: (g: AdminGuest) => void copyMessage(g),
    onCopyLink: (g: AdminGuest) => void copyLink(g),
    onPreview: preview,
    onEdit: (g: AdminGuest) => setDialog({ kind: 'edit', guest: g }),
    onDelete: (g: AdminGuest) => setDialog({ kind: 'delete', guest: g }),
    onToggle: (g: AdminGuest, flag: 'invited_in_person' | 'online_sent', value: boolean) => void toggleFlag(g, flag, value),
    onSaveMessage: saveMessage,
  };

  const set = <K extends keyof GuestFilters>(key: K, value: GuestFilters[K]) => setFilters((f) => ({ ...f, [key]: value }));
  const bar = (pct: number) => (
    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-champagne-light/70" aria-hidden="true">
      <div className="h-full rounded-full bg-wine transition-all" style={{ width: `${pct}%` }} />
    </div>
  );

  return (
    <div className="min-h-svh pb-24">
      <header className="sticky top-0 z-30 border-b border-champagne/40 bg-ivory/95 backdrop-blur">
        <div className="mx-auto max-w-6xl px-4 pb-3 pt-3 md:px-8">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h1 className="text-3xl leading-none md:text-4xl">Guest Manager</h1>
              <p className="mt-1 truncate text-xs text-ink-soft">{email}</p>
            </div>
            <div className="flex items-center gap-1.5">
              <button type="button" onClick={() => void load()} disabled={refreshing} aria-label="Tải lại danh sách" className="flex h-11 w-11 items-center justify-center rounded-full border border-champagne/50 bg-white/70 hover:bg-champagne-light/60">
                <RefreshCw className={`h-5 w-5 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
              </button>
              <button type="button" onClick={() => setDialog({ kind: 'template' })} aria-label="Chỉnh mẫu tin nhắn" className="flex h-11 w-11 items-center justify-center rounded-full border border-champagne/50 bg-white/70 hover:bg-champagne-light/60">
                <MessageSquareText className="h-5 w-5" aria-hidden="true" />
              </button>
              <button type="button" onClick={() => void onSignOut()} aria-label="Đăng xuất" className="flex h-11 w-11 items-center justify-center rounded-full border border-champagne/50 bg-white/70 hover:bg-champagne-light/60">
                <LogOut className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="mt-3 flex gap-2" role="tablist" aria-label="Chọn mục quản lý">
            {([['guests', 'Khách mời'], ['wishes', 'Lời chúc']] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={view === key}
                onClick={() => setView(key)}
                className={`flex min-h-10 flex-1 items-center justify-center gap-2 rounded-full border px-4 text-sm ${view === key ? 'border-wine bg-wine/10 text-wine' : 'border-champagne/60 bg-white/60 text-ink-soft'}`}
              >
                {label}
                {key === 'wishes' && pendingWishes > 0 && (
                  <span className="rounded-full bg-wine px-2 py-0.5 text-xs text-white" aria-label={`${pendingWishes} lời chúc chờ duyệt`} data-testid="wish-badge">{pendingWishes}</span>
                )}
              </button>
            ))}
          </div>

          {view === 'guests' && (
            <>
          {guests && (
            <div className="mt-3 grid grid-cols-2 gap-3 text-sm" data-testid="stats">
              <div>
                <p className="flex justify-between"><span>Đã gửi thiệp online</span><strong>{stats.onlineSent}/{stats.total}</strong></p>
                {bar(stats.sentPercent)}
              </div>
              <div>
                <p className="flex justify-between"><span>Đã mời trực tiếp</span><strong>{stats.invitedInPerson}/{stats.total}</strong></p>
                {bar(stats.invitedPercent)}
              </div>
              <p className="col-span-2 text-xs text-ink-soft">
                RSVP: {stats.attending} tham dự ({stats.attendees} người) · {stats.declined} từ chối · {stats.pending} chưa phản hồi
              </p>
            </div>
          )}

          <div className="mt-3 flex gap-2">
            <input
              type="search"
              inputMode="search"
              aria-label="Tìm khách"
              placeholder="Tìm tên khách (không cần dấu)…"
              className="field !min-h-11 flex-1"
              value={filters.query}
              onChange={(e) => set('query', e.target.value)}
            />
            <button type="button" onClick={() => setDialog({ kind: 'import' })} className="btn btn-ghost shrink-0 !px-3" aria-label="Nhập khách từ file CSV" title="Nhập khách từ file CSV">
              <FileUp className="h-5 w-5" aria-hidden="true" />
            </button>
            <button type="button" onClick={() => setDialog({ kind: 'create' })} className="btn btn-primary shrink-0 !px-4">
              <Plus className="h-5 w-5" aria-hidden="true" /> <span className="hidden min-[420px]:inline">Thêm khách</span><span className="min-[420px]:hidden">Thêm</span>
            </button>
          </div>

          <div className="-mx-4 mt-2 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0">
            <select aria-label="Lọc theo nhóm" className={selectClass} value={filters.group} onChange={(e) => set('group', e.target.value as GuestGroup | 'all')}>
              <option value="all">Mọi nhóm</option>
              {(Object.keys(GROUP_LABEL) as GuestGroup[]).map((g) => <option key={g} value={g}>{GROUP_LABEL[g]}</option>)}
            </select>
            <select aria-label="Lọc theo mời trực tiếp" className={selectClass} value={filters.invited} onChange={(e) => set('invited', e.target.value as GuestFilters['invited'])}>
              <option value="all">Mời trực tiếp: tất cả</option>
              <option value="no">Chưa mời trực tiếp</option>
              <option value="yes">Đã mời trực tiếp</option>
            </select>
            <select aria-label="Lọc theo gửi thiệp online" className={selectClass} value={filters.sent} onChange={(e) => set('sent', e.target.value as GuestFilters['sent'])}>
              <option value="all">Gửi online: tất cả</option>
              <option value="no">Chưa gửi online</option>
              <option value="yes">Đã gửi online</option>
            </select>
            <select aria-label="Lọc theo RSVP" className={selectClass} value={filters.rsvp} onChange={(e) => set('rsvp', e.target.value as GuestFilters['rsvp'])}>
              <option value="all">RSVP: tất cả</option>
              {(Object.keys(RSVP_LABEL) as Array<keyof typeof RSVP_LABEL>).map((k) => <option key={k} value={k}>{RSVP_LABEL[k]}</option>)}
            </select>
            <select aria-label="Sắp xếp" className={selectClass} value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
              <option value="newest">Mới thêm trước</option>
              <option value="oldest">Cũ nhất trước</option>
              <option value="name-asc">Tên A → Z</option>
              <option value="name-desc">Tên Z → A</option>
              <option value="unsent-first">Chưa gửi online trước</option>
            </select>
          </div>
            </>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-4 md:px-8">
        {view === 'wishes' ? (
          <WishesPanel wishes={wishes} error={wishError} onSetStatus={(w, st) => void setWishStatus(w, st)} onDelete={deleteWish} onApproveAll={approveAllWishes} onRetry={() => void loadWishes()} />
        ) : (
          <>
        {isLocalBaseUrl(baseUrl) && (
          <p role="status" className="mb-4 flex items-start gap-2 rounded-xl border border-champagne bg-champagne-light/50 px-4 py-3 text-sm text-ink">
            <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-champagne-dark" aria-hidden="true" />
            <span>Link thiệp đang dùng địa chỉ {baseUrl}, chỉ mở được trên mạng của bạn. Hãy mở trang này từ địa chỉ web thật (hoặc đặt VITE_SITE_URL trên Vercel) trước khi gửi cho khách.</span>
          </p>
        )}

        {loadError && (
          <div role="alert" className="rounded-2xl border border-wine/30 bg-wine/5 p-5 text-sm text-wine">
            <p>{loadError}</p>
            <button type="button" className="btn btn-ghost mt-3" onClick={() => void load()}>Thử lại</button>
          </div>
        )}
        {!guests && !loadError && <p className="py-16 text-center text-ink-soft" role="status">Đang tải danh sách khách…</p>}

        {guests && (
          <>
            <p className="mb-3 text-sm text-ink-soft" data-testid="result-count">
              {filtering ? `${visible.length}/${stats.total} khách` : `${stats.total} khách`}
              {filtering && <button type="button" className="ml-3 text-wine underline underline-offset-2" onClick={() => setFilters(DEFAULT_FILTERS)}>Xoá bộ lọc</button>}
            </p>
            {visible.length === 0 ? (
              <div className="card px-6 py-12 text-center text-ink-soft">
                {stats.total === 0 ? (
                  <>
                    <p>Chưa có khách nào.</p>
                    <button type="button" className="btn btn-primary mt-4" onClick={() => setDialog({ kind: 'create' })}>Thêm khách đầu tiên</button>
                  </>
                ) : (
                  <p>Không có khách nào khớp bộ lọc.</p>
                )}
              </div>
            ) : (
              <GuestList guests={visible} ctx={ctx} defaultTemplate={defaultTemplate} expanded={expanded} onToggleExpanded={toggleExpanded} {...actions} />
            )}
          </>
        )}
          </>
        )}
      </main>

      {dialog?.kind === 'create' && (
        <GuestForm mode="create" initial={initialForm()} guests={all} onSubmit={submitForm} onClose={() => setDialog(null)} />
      )}
      {dialog?.kind === 'edit' && (
        <GuestForm mode="edit" initial={formFromGuest(dialog.guest, wedding.events)} guests={all} editing={dialog.guest} onSubmit={submitForm} onClose={() => setDialog(null)} />
      )}
      {dialog?.kind === 'import' && <ImportPanel guests={all} onImport={importGuests} onClose={() => setDialog(null)} />}
      {dialog?.kind === 'template' && (
        <TemplatePanel
          initial={defaultTemplate}
          sample={all[0] ?? null}
          ctx={ctx}
          onClose={() => setDialog(null)}
          onSave={async (value) => {
            try {
              await api.saveDefaultTemplate(value);
              setDefaultTemplate(value);
              notify('ok', 'Đã lưu mẫu tin nhắn');
              setDialog(null);
            } catch (e) {
              handleError(e);
            }
          }}
        />
      )}
      {dialog?.kind === 'created' && (
        <Modal title="Đã thêm khách" onClose={() => setDialog(null)}>
          <p className="text-ink">{dialog.guest.displayName}</p>
          <p className="mt-3 break-all rounded-xl bg-cream px-3 py-2 font-mono text-[0.78rem]" data-testid="created-link">{invitationUrl(baseUrl, dialog.guest.token)}</p>
          <p className="mt-2 text-sm text-ink-soft">Link đã dùng được ngay, không cần deploy lại.</p>
          <div className="mt-5 flex flex-col gap-3">
            <button type="button" className="btn btn-primary" onClick={() => void copyMessage(dialog.guest)}>Copy tin mời</button>
            <div className="flex gap-3">
              <button type="button" className="btn btn-ghost flex-1" onClick={() => void copyLink(dialog.guest)}>Copy link</button>
              <button type="button" className="btn btn-ghost flex-1" onClick={() => preview(dialog.guest)}>Xem trước</button>
            </div>
            <button type="button" className="btn btn-ghost" onClick={() => setDialog({ kind: 'create' })}>Thêm khách khác</button>
          </div>
        </Modal>
      )}
      {dialog?.kind === 'delete' && (
        <ConfirmDialog
          title="Xoá khách mời?"
          danger
          confirmLabel={dialog.guest.rsvp ? 'Xoá khách và RSVP' : 'Xoá khách'}
          ackLabel={dialog.guest.rsvp ? 'Tôi hiểu phản hồi RSVP của khách này sẽ bị xoá vĩnh viễn.' : undefined}
          busy={deleting}
          onConfirm={() => void confirmDelete()}
          onCancel={() => setDialog(null)}
        >
          <p>
            Bạn sắp xoá <strong className="text-ink">{dialog.guest.displayName}</strong>. Link thiệp của khách này sẽ không mở được nữa.
          </p>
          {(dialog.guest.onlineSent || dialog.guest.invitedInPerson) && (
            <p className="rounded-xl bg-champagne-light/60 px-3 py-2 text-ink">
              ⚠ Khách này đã được đánh dấu {[dialog.guest.invitedInPerson && 'đã mời trực tiếp', dialog.guest.onlineSent && 'đã gửi thiệp online'].filter(Boolean).join(' và ')}.
            </p>
          )}
          {dialog.guest.rsvp && (
            <p className="rounded-xl bg-wine/10 px-3 py-2 text-wine">
              ⚠ Khách đã phản hồi RSVP ({RSVP_LABEL[dialog.guest.rsvp.status]}{dialog.guest.rsvp.status === 'attending' ? `, ${dialog.guest.rsvp.attendeeCount} người` : ''}). Xoá khách sẽ xoá luôn phản hồi này.
            </p>
          )}
          <p>Thao tác này không hoàn tác được.</p>
        </ConfirmDialog>
      )}

      <Toast toast={toast} />
    </div>
  );
}

/** Dựng nhanh đối tượng khách vừa tạo từ form (đủ để hiện link và tạo tin nhắn ngay). */
function formAsGuest(form: GuestFormValues, id: string, token: string): AdminGuest {
  return {
    id,
    token,
    displayName: form.displayName.trim(),
    internalName: form.internalName.trim() || undefined,
    salutation: form.salutation.trim() || undefined,
    guestGroup: form.guestGroup,
    maxAttendees: Number(form.maxAttendees),
    pronoun: form.pronoun.trim() || undefined,
    notes: form.notes.trim() || undefined,
    invitedInPerson: false,
    onlineSent: false,
    createdAt: new Date().toISOString(),
    eventIds: form.eventIds,
    rsvp: null,
  };
}
