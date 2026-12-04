import { Check, EyeOff, Trash2, Undo2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { WISH_STATUS_LABEL, countWishes, filterWishes, formatWishTime, type AdminWish, type WishFilter, type WishStatus } from '../../lib/wishAdmin';
import { Badge, ConfirmDialog } from './adminUi';

const FILTERS: Array<{ key: WishFilter; label: string }> = [
  { key: 'pending', label: 'Chờ duyệt' },
  { key: 'approved', label: 'Đã duyệt' },
  { key: 'rejected', label: 'Đã từ chối' },
  { key: 'all', label: 'Tất cả' },
];
const TONE: Record<WishStatus, 'warn' | 'ok' | 'bad'> = { pending: 'warn', approved: 'ok', rejected: 'bad' };

/** Tab "Lời chúc": duyệt, từ chối hoặc xoá lời chúc khách gửi từ thiệp. Lời chúc chỉ hiện công khai sau khi được duyệt. */
export function WishesPanel({
  wishes,
  error,
  onSetStatus,
  onDelete,
  onApproveAll,
  onRetry,
}: {
  wishes: AdminWish[] | null;
  error: string;
  onSetStatus: (wish: AdminWish, status: WishStatus) => void;
  onDelete: (wish: AdminWish) => Promise<void>;
  onApproveAll: (list: AdminWish[]) => Promise<void>;
  onRetry: () => void;
}) {
  const [filter, setFilter] = useState<WishFilter>('pending');
  const [toDelete, setToDelete] = useState<AdminWish | null>(null);
  const [confirmAll, setConfirmAll] = useState(false);
  const [busy, setBusy] = useState(false);

  const list = useMemo(() => wishes ?? [], [wishes]);
  const counts = useMemo(() => countWishes(list), [list]);
  const shown = useMemo(() => filterWishes(list, filter), [list, filter]);
  const pending = useMemo(() => filterWishes(list, 'pending'), [list]);

  if (error) {
    return (
      <div role="alert" className="rounded-2xl border border-wine/30 bg-wine/5 p-5 text-sm text-wine">
        <p>{error}</p>
        <button type="button" className="btn btn-ghost mt-3" onClick={onRetry}>Thử lại</button>
      </div>
    );
  }
  if (wishes === null) return <p className="py-10 text-center text-ink-soft" role="status">Đang tải lời chúc…</p>;

  return (
    <div data-testid="wishes-panel">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Lọc lời chúc">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            aria-pressed={filter === f.key}
            onClick={() => setFilter(f.key)}
            className={`min-h-10 rounded-full border px-4 text-sm ${filter === f.key ? 'border-wine bg-wine/10 text-wine' : 'border-champagne/60 bg-white/60 text-ink-soft'}`}
          >
            {f.label} ({counts[f.key]})
          </button>
        ))}
        {pending.length > 1 && (
          <button type="button" className="btn btn-ghost ml-auto !min-h-10 !px-4 !text-sm" onClick={() => setConfirmAll(true)}>
            Duyệt tất cả ({pending.length})
          </button>
        )}
      </div>

      {shown.length === 0 ? (
        <p className="py-12 text-center text-ink-soft">{filter === 'pending' ? 'Không có lời chúc nào đang chờ duyệt.' : 'Chưa có lời chúc nào trong mục này.'}</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {shown.map((w) => (
            <li key={w.id} className="card p-4" data-testid="wish-card" data-status={w.status}>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <strong className="break-words text-ink">{w.name}</strong>
                <Badge tone={TONE[w.status]}>{WISH_STATUS_LABEL[w.status]}</Badge>
              </div>
              <p className="mt-0.5 text-xs text-ink-soft">
                {formatWishTime(w.createdAt)}
                {w.guestName ? ` · từ link của khách "${w.guestName}"` : ' · không qua link cá nhân'}
              </p>
              <p className="mt-3 whitespace-pre-wrap break-words text-[0.95rem] leading-relaxed text-ink">{w.message}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {w.status !== 'approved' && (
                  <button type="button" className="btn btn-primary !min-h-11 !px-4 !text-sm" onClick={() => onSetStatus(w, 'approved')}>
                    <Check className="h-4 w-4" aria-hidden="true" /> Duyệt
                  </button>
                )}
                {w.status === 'pending' && (
                  <button type="button" className="btn btn-ghost !min-h-11 !px-4 !text-sm" onClick={() => onSetStatus(w, 'rejected')}>
                    <EyeOff className="h-4 w-4" aria-hidden="true" /> Từ chối
                  </button>
                )}
                {w.status === 'approved' && (
                  <button type="button" className="btn btn-ghost !min-h-11 !px-4 !text-sm" onClick={() => onSetStatus(w, 'rejected')}>
                    <EyeOff className="h-4 w-4" aria-hidden="true" /> Ẩn khỏi thiệp
                  </button>
                )}
                {w.status === 'rejected' && (
                  <button type="button" className="btn btn-ghost !min-h-11 !px-4 !text-sm" onClick={() => onSetStatus(w, 'pending')}>
                    <Undo2 className="h-4 w-4" aria-hidden="true" /> Chuyển lại chờ duyệt
                  </button>
                )}
                <button type="button" className="btn btn-ghost !min-h-11 !px-3 !text-sm text-wine" onClick={() => setToDelete(w)} aria-label={`Xoá lời chúc của ${w.name}`}>
                  <Trash2 className="h-4 w-4" aria-hidden="true" /> Xoá
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {toDelete && (
        <ConfirmDialog
          title="Xoá lời chúc?"
          confirmLabel="Xoá lời chúc"
          danger
          busy={busy}
          onCancel={() => setToDelete(null)}
          onConfirm={() => {
            setBusy(true);
            void onDelete(toDelete).finally(() => {
              setBusy(false);
              setToDelete(null);
            });
          }}
        >
          <p>Lời chúc của <strong>{toDelete.name}</strong> sẽ bị xoá vĩnh viễn và không khôi phục được. Nếu chỉ muốn ẩn khỏi thiệp, hãy chọn "Từ chối" hoặc "Ẩn khỏi thiệp".</p>
        </ConfirmDialog>
      )}
      {confirmAll && (
        <ConfirmDialog
          title={`Duyệt ${pending.length} lời chúc?`}
          confirmLabel="Duyệt tất cả"
          busy={busy}
          onCancel={() => setConfirmAll(false)}
          onConfirm={() => {
            setBusy(true);
            void onApproveAll(pending).finally(() => {
              setBusy(false);
              setConfirmAll(false);
            });
          }}
        >
          <p>Tất cả lời chúc đang chờ duyệt sẽ hiện công khai trên thiệp. Hãy chắc chắn bạn đã đọc qua nội dung.</p>
        </ConfirmDialog>
      )}
    </div>
  );
}
