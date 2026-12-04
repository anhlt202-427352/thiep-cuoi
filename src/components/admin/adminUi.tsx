import { MoreVertical, X } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

/** Các mảnh giao diện dùng chung của trang quản lý: hộp thoại, menu thao tác, thông báo nhanh. */

export function Modal({ title, onClose, children, labelledBy = 'modal-title' }: { title: string; onClose: () => void; children: ReactNode; labelledBy?: string }) {
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    panel.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-ink/50 md:items-center md:p-6" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        tabIndex={-1}
        className="max-h-[92svh] w-full overflow-y-auto rounded-t-3xl bg-ivory p-5 shadow-2xl outline-none md:max-w-xl md:rounded-3xl md:p-7"
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <h2 id={labelledBy} className="text-2xl text-wine">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Đóng" className="-mr-2 -mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-champagne-light/60">
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function ConfirmDialog({
  title,
  children,
  confirmLabel,
  danger = false,
  ackLabel,
  busy = false,
  onConfirm,
  onCancel,
}: {
  title: string;
  children: ReactNode;
  confirmLabel: string;
  danger?: boolean;
  /** Nếu có: phải tick ô xác nhận này mới bấm được nút đồng ý */
  ackLabel?: string;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const [ack, setAck] = useState(false);
  return (
    <Modal title={title} onClose={onCancel}>
      <div className="space-y-3 text-[0.95rem] text-ink-soft">{children}</div>
      {ackLabel && (
        <label className="mt-4 flex items-start gap-3 rounded-xl border border-wine/30 bg-wine/5 p-3 text-sm text-ink">
          <input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[#6e0e27]" />
          <span>{ackLabel}</span>
        </label>
      )}
      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={busy}>Huỷ</button>
        <button
          type="button"
          className={`btn ${danger ? 'bg-wine text-white hover:bg-[#62222d]' : 'btn-primary'}`}
          onClick={onConfirm}
          disabled={busy || (Boolean(ackLabel) && !ack)}
        >
          {busy ? 'Đang xử lý…' : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

export interface MenuItem {
  label: string;
  onSelect: () => void;
  danger?: boolean;
}

export function ActionMenu({ items, label }: { items: MenuItem[]; label: string }) {
  const [pos, setPos] = useState<{ top: number; right: number } | null>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLUListElement>(null);
  const open = pos !== null;

  // Menu hiển thị trong <body> (position: fixed) để không bị khung bảng/thẻ có overflow cắt mất khi danh sách ngắn.
  function toggle() {
    if (open) return setPos(null);
    const rect = button.current?.getBoundingClientRect();
    if (!rect) return;
    const menuHeight = items.length * 44 + 12;
    const below = window.innerHeight - rect.bottom;
    const top = below >= menuHeight + 8 || rect.top < menuHeight + 8 ? rect.bottom + 6 : rect.top - menuHeight - 6;
    setPos({ top: Math.max(8, top), right: Math.max(8, window.innerWidth - rect.right) });
  }

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      const t = e.target as Node;
      if (!button.current?.contains(t) && !menu.current?.contains(t)) setPos(null);
    };
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setPos(null);
    const dismiss = () => setPos(null);
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', esc);
    window.addEventListener('resize', dismiss);
    window.addEventListener('scroll', dismiss, true);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', esc);
      window.removeEventListener('resize', dismiss);
      window.removeEventListener('scroll', dismiss, true);
    };
  }, [open]);

  return (
    <div className="relative">
      <button
        ref={button}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={label}
        onClick={toggle}
        className="flex h-11 w-11 items-center justify-center rounded-full border border-champagne/50 bg-white/70 hover:bg-champagne-light/60"
      >
        <MoreVertical className="h-5 w-5" aria-hidden="true" />
      </button>
      {pos &&
        createPortal(
          <ul
            ref={menu}
            role="menu"
            style={{ position: 'fixed', top: pos.top, right: pos.right }}
            className="z-[60] min-w-48 overflow-hidden rounded-2xl border border-champagne/40 bg-white py-1 shadow-xl"
          >
            {items.map((item) => (
              <li key={item.label} role="none">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setPos(null);
                    item.onSelect();
                  }}
                  className={`block min-h-11 w-full px-4 py-2.5 text-left text-[0.95rem] hover:bg-champagne-light/50 ${item.danger ? 'text-wine' : 'text-ink'}`}
                >
                  {item.label}
                </button>
              </li>
            ))}
          </ul>,
          document.body,
        )}
    </div>
  );
}

export interface ToastState {
  id: number;
  kind: 'ok' | 'error';
  text: string;
}

export function Toast({ toast }: { toast: ToastState | null }) {
  if (!toast) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-5 z-[80] flex justify-center px-4" aria-live="polite">
      <p
        role={toast.kind === 'error' ? 'alert' : 'status'}
        className={`pointer-events-auto max-w-md rounded-full px-5 py-3 text-center text-sm shadow-xl ${toast.kind === 'ok' ? 'bg-ink text-ivory' : 'bg-wine text-white'}`}
      >
        {toast.text}
      </p>
    </div>
  );
}

export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'ok' | 'warn' | 'bad' | 'info' }) {
  const tones = {
    neutral: 'bg-cream text-ink-soft border-champagne/40',
    ok: 'bg-sage/25 text-ink border-sage/50',
    warn: 'bg-champagne-light/70 text-champagne-dark border-champagne/50',
    bad: 'bg-wine/10 text-wine border-wine/30',
    info: 'bg-blush/60 text-wine border-wine/20',
  } as const;
  return <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${tones[tone]}`}>{children}</span>;
}
