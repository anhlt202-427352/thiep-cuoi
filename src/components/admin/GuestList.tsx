import { ChevronDown, Copy } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { GROUP_LABEL, RSVP_LABEL, invitationUrl, renderTemplate, rsvpState, templateValues, type AdminGuest, type MessageContext } from '../../lib/guestAdmin';
import { MessageEditor } from './MessageEditor';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { ActionMenu, Badge } from './adminUi';

export interface GuestActions {
  onCopyMessage: (g: AdminGuest) => void;
  onCopyLink: (g: AdminGuest) => void;
  onPreview: (g: AdminGuest) => void;
  onEdit: (g: AdminGuest) => void;
  onDelete: (g: AdminGuest) => void;
  onToggle: (g: AdminGuest, flag: 'invited_in_person' | 'online_sent', value: boolean) => void;
  onSaveMessage: (g: AdminGuest, message: string | null) => Promise<void>;
}

interface ListProps extends GuestActions {
  guests: AdminGuest[];
  ctx: MessageContext;
  defaultTemplate: string;
  /** Khách đang mở phần chi tiết */
  expanded: Set<string>;
  onToggleExpanded: (id: string) => void;
}

function RsvpBadge({ guest }: { guest: AdminGuest }) {
  const state = rsvpState(guest);
  const text = state === 'attending' ? `${RSVP_LABEL.attending} · ${guest.rsvp?.attendeeCount} người` : RSVP_LABEL[state];
  return <Badge tone={state === 'attending' ? 'ok' : state === 'declined' ? 'bad' : 'neutral'}>{text}</Badge>;
}

const FLAG_TEXT = { invited_in_person: 'Đã mời trực tiếp', online_sent: 'Đã gửi thiệp online' } as const;

function FlagCheck({ guest, flag, onToggle, compact = false }: { guest: AdminGuest; flag: 'invited_in_person' | 'online_sent'; onToggle: GuestActions['onToggle']; compact?: boolean }) {
  const checked = flag === 'invited_in_person' ? guest.invitedInPerson : guest.onlineSent;
  const row = compact ? 'inline-flex min-h-9 min-w-9 items-center justify-center' : 'flex min-h-11 flex-1 items-center gap-3 rounded-xl border border-champagne/40 bg-white/60 px-3';
  return (
    <label className={row}>
      <input type="checkbox" className="h-5 w-5 accent-[#6e0e27]" checked={checked} onChange={(e) => onToggle(guest, flag, e.target.checked)} aria-label={`${FLAG_TEXT[flag]}: ${guest.displayName}`} />
      {!compact && <span className="text-sm">{FLAG_TEXT[flag]}</span>}
    </label>
  );
}

function Detail({ guest, ctx, defaultTemplate, actions }: { guest: AdminGuest; ctx: MessageContext; defaultTemplate: string; actions: GuestActions }) {
  const url = invitationUrl(ctx.baseUrl, guest.token);
  const [draft, setDraft] = useState(guest.inviteMessage ?? defaultTemplate);
  const [busy, setBusy] = useState(false);
  const isCustom = Boolean(guest.inviteMessage?.trim());
  const preview = renderTemplate(draft, templateValues(guest, ctx));
  const changed = draft.trim() !== (guest.inviteMessage ?? defaultTemplate).trim();

  async function save(value: string | null) {
    setBusy(true);
    try {
      await actions.onSaveMessage(guest, value);
      if (value === null) setDraft(defaultTemplate);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4 border-t border-champagne/30 pt-4 text-sm">
      <div>
        <p className="text-xs uppercase tracking-wider text-ink-soft">Link thiệp cá nhân</p>
        <p className="mt-1 break-all rounded-xl bg-cream px-3 py-2 font-mono text-[0.78rem] text-ink" data-testid="guest-link">{url}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <button type="button" className="btn btn-ghost !min-h-10 !px-4 !text-sm" onClick={() => actions.onCopyLink(guest)}>Copy link</button>
          <button type="button" className="btn btn-ghost !min-h-10 !px-4 !text-sm" onClick={() => actions.onPreview(guest)}>Xem trước thiệp</button>
        </div>
      </div>
      {guest.notes && (
        <div>
          <p className="text-xs uppercase tracking-wider text-ink-soft">Ghi chú</p>
          <p className="mt-1 whitespace-pre-wrap text-ink">{guest.notes}</p>
        </div>
      )}
      {guest.rsvp?.note && (
        <div>
          <p className="text-xs uppercase tracking-wider text-ink-soft">Lời nhắn khi xác nhận</p>
          <p className="mt-1 whitespace-pre-wrap text-ink">{guest.rsvp.note}</p>
        </div>
      )}
      <div>
        <p className="mb-1 flex items-center gap-2 text-xs uppercase tracking-wider text-ink-soft">
          Tin nhắn mời {isCustom ? <Badge tone="info">Tin riêng</Badge> : <Badge>Mẫu mặc định</Badge>}
        </p>
        <MessageEditor id={`msg-${guest.id}`} value={draft} onChange={setDraft} preview={preview} rows={5} />
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className="btn btn-primary !min-h-10 !px-4 !text-sm" disabled={busy || !changed} onClick={() => void save(draft.trim() === defaultTemplate.trim() ? null : draft)}>
            {busy ? 'Đang lưu…' : 'Lưu tin nhắn riêng'}
          </button>
          {isCustom && (
            <button type="button" className="btn btn-ghost !min-h-10 !px-4 !text-sm" disabled={busy} onClick={() => void save(null)}>Dùng mẫu mặc định</button>
          )}
        </div>
      </div>
    </div>
  );
}

function menuItems(g: AdminGuest, a: GuestActions, onToggleExpanded: (id: string) => void) {
  return [
    { label: 'Sửa thông tin', onSelect: () => a.onEdit(g) },
    { label: 'Sửa tin nhắn riêng', onSelect: () => onToggleExpanded(g.id) },
    { label: 'Copy link', onSelect: () => a.onCopyLink(g) },
    { label: 'Xem trước thiệp', onSelect: () => a.onPreview(g) },
    { label: 'Xoá khách', onSelect: () => a.onDelete(g), danger: true },
  ];
}

function CopyMessageButton({ guest, onCopy, className = '' }: { guest: AdminGuest; onCopy: (g: AdminGuest) => void; className?: string }) {
  return (
    <button type="button" onClick={() => onCopy(guest)} className={`btn btn-primary ${className}`} aria-label={`Copy tin mời cho ${guest.displayName}`}>
      <Copy className="h-4 w-4" aria-hidden="true" /> Copy tin mời
    </button>
  );
}

function Card({ guest, ctx, defaultTemplate, open, onToggleExpanded, actions }: { guest: AdminGuest; ctx: MessageContext; defaultTemplate: string; open: boolean; onToggleExpanded: (id: string) => void; actions: GuestActions }) {
  return (
    <article className="card p-4" data-testid="guest-card" data-guest-id={guest.id}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="break-words font-sans text-[1.05rem] font-semibold leading-snug text-ink">{guest.displayName}</h3>
          {guest.internalName && guest.internalName !== guest.displayName && <p className="truncate text-sm text-ink-soft">{guest.internalName}</p>}
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Badge tone="warn">{GROUP_LABEL[guest.guestGroup]}</Badge>
            <RsvpBadge guest={guest} />
          </div>
        </div>
        <ActionMenu label={`Thao tác khác cho ${guest.displayName}`} items={menuItems(guest, actions, onToggleExpanded)} />
      </div>
      {guest.notes && !open && <p className="mt-2 line-clamp-1 text-sm text-ink-soft">📝 {guest.notes}</p>}
      <CopyMessageButton guest={guest} onCopy={actions.onCopyMessage} className="mt-3 w-full" />
      <div className="mt-3 flex flex-col gap-2 min-[380px]:flex-row">
        <FlagCheck guest={guest} flag="invited_in_person" onToggle={actions.onToggle} />
        <FlagCheck guest={guest} flag="online_sent" onToggle={actions.onToggle} />
      </div>
      <button type="button" onClick={() => onToggleExpanded(guest.id)} aria-expanded={open} className="mt-3 flex min-h-10 w-full items-center justify-center gap-1 text-sm text-wine">
        {open ? 'Thu gọn' : 'Chi tiết, link và tin nhắn'} <ChevronDown className={`h-4 w-4 transition ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {open && <Detail key={`${guest.id}:${guest.inviteMessage ?? ''}:${defaultTemplate}`} guest={guest} ctx={ctx} defaultTemplate={defaultTemplate} actions={actions} />}
    </article>
  );
}

function Table({ guests, ctx, defaultTemplate, expanded, onToggleExpanded, ...actions }: ListProps) {
  return (
    <div className="overflow-hidden rounded-2xl border border-champagne/40 bg-white/70">
      <table className="w-full text-left text-sm">
        <thead className="bg-cream text-xs uppercase tracking-wider text-ink-soft">
          <tr>
            <th scope="col" className="px-4 py-3">Khách</th>
            <th scope="col" className="px-3 py-3">Nhóm</th>
            <th scope="col" className="px-3 py-3">RSVP</th>
            <th scope="col" className="px-3 py-3 text-center">Mời trực tiếp</th>
            <th scope="col" className="px-3 py-3 text-center">Gửi online</th>
            <th scope="col" className="px-3 py-3">Ghi chú</th>
            <th scope="col" className="px-3 py-3 text-right">Thao tác</th>
          </tr>
        </thead>
        <tbody>
          {guests.map((g) => {
            const open = expanded.has(g.id);
            return (
              <FragmentRow key={g.id} open={open} detail={<Detail key={`${g.id}:${g.inviteMessage ?? ''}:${defaultTemplate}`} guest={g} ctx={ctx} defaultTemplate={defaultTemplate} actions={actions} />}>
                <td className="px-4 py-3 align-middle">
                  <button type="button" className="text-left" onClick={() => onToggleExpanded(g.id)} aria-expanded={open}>
                    <span className="block font-semibold text-ink">{g.displayName}</span>
                    {g.internalName && g.internalName !== g.displayName && <span className="block text-ink-soft">{g.internalName}</span>}
                  </button>
                </td>
                <td className="px-3 py-3 align-middle"><Badge tone="warn">{GROUP_LABEL[g.guestGroup]}</Badge></td>
                <td className="px-3 py-3 align-middle"><RsvpBadge guest={g} /></td>
                <td className="px-3 py-3 text-center align-middle"><FlagCheck guest={g} flag="invited_in_person" onToggle={actions.onToggle} compact /></td>
                <td className="px-3 py-3 text-center align-middle"><FlagCheck guest={g} flag="online_sent" onToggle={actions.onToggle} compact /></td>
                <td className="max-w-[14rem] truncate px-3 py-3 align-middle text-ink-soft" title={g.notes}>{g.notes ?? ''}</td>
                <td className="px-3 py-3 align-middle">
                  <div className="flex items-center justify-end gap-2">
                    <CopyMessageButton guest={g} onCopy={actions.onCopyMessage} className="!min-h-10 !px-4 !text-sm" />
                    <ActionMenu label={`Thao tác khác cho ${g.displayName}`} items={menuItems(g, actions, onToggleExpanded)} />
                  </div>
                </td>
              </FragmentRow>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** Một dòng bảng kèm (tuỳ chọn) dòng chi tiết bung ra bên dưới. */
function FragmentRow({ children, open, detail }: { children: ReactNode; open: boolean; detail: ReactNode }) {
  return (
    <>
      <tr className="border-t border-champagne/30 hover:bg-champagne-light/20" data-testid="guest-row">{children}</tr>
      {open && (
        <tr className="bg-cream/40">
          <td colSpan={7} className="px-6 pb-5">{detail}</td>
        </tr>
      )}
    </>
  );
}

export function GuestList(props: ListProps) {
  const wide = useMediaQuery('(min-width: 768px)');
  const { guests, ctx, defaultTemplate, expanded, onToggleExpanded, ...actions } = props;
  if (guests.length === 0) return null;
  if (wide) return <Table {...props} />;
  return (
    <div className="space-y-3">
      {guests.map((g) => (
        <Card key={g.id} guest={g} ctx={ctx} defaultTemplate={defaultTemplate} open={expanded.has(g.id)} onToggleExpanded={onToggleExpanded} actions={actions} />
      ))}
    </div>
  );
}

