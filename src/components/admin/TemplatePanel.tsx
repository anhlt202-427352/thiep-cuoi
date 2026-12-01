import { useState } from 'react';
import { DEFAULT_TEMPLATE, renderTemplate, templateValues, type AdminGuest, type MessageContext } from '../../lib/guestAdmin';
import { MessageEditor } from './MessageEditor';
import { Modal } from './adminUi';

/** Hộp thoại chỉnh mẫu tin nhắn mặc định (lưu trên Supabase để đồng bộ giữa các thiết bị). */
export function TemplatePanel({
  initial,
  sample,
  ctx,
  onSave,
  onClose,
}: {
  initial: string;
  sample: AdminGuest | null;
  ctx: MessageContext;
  onSave: (value: string) => Promise<void>;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState(initial);
  const [busy, setBusy] = useState(false);
  const preview = sample ? renderTemplate(draft, templateValues(sample, ctx)) : draft;
  const changed = draft !== initial;

  async function save() {
    setBusy(true);
    try {
      await onSave(draft.trim() ? draft : DEFAULT_TEMPLATE);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title="Mẫu tin nhắn mặc định" onClose={onClose}>
      <p className="mb-3 text-sm text-ink-soft">Dùng cho mọi khách chưa có tin nhắn riêng. Xem trước theo khách{sample ? ` "${sample.displayName}"` : ' mẫu'}.</p>
      <MessageEditor id="default-template" value={draft} onChange={setDraft} preview={preview} rows={6} />
      <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
        <button type="button" className="btn btn-ghost" onClick={() => setDraft(DEFAULT_TEMPLATE)} disabled={busy}>Khôi phục mẫu gốc</button>
        <div className="flex flex-col-reverse gap-3 sm:flex-row">
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>Đóng</button>
          <button type="button" className="btn btn-primary" onClick={() => void save()} disabled={busy || !changed}>{busy ? 'Đang lưu…' : 'Lưu mẫu'}</button>
        </div>
      </div>
    </Modal>
  );
}

