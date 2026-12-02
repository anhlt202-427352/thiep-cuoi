import { Download, FileUp } from 'lucide-react';
import { useRef, useState } from 'react';
import { wedding } from '../../config/wedding';
import type { AdminGuest } from '../../lib/guestAdmin';
import { MAX_IMPORT_ROWS, defaultSelection, planGuestImport, sampleCsv, type ImportPlan, type ImportRow } from '../../lib/guestImport';
import { Modal } from './adminUi';

export interface ImportOutcome {
  added: number;
  failed: Array<{ line: number; name: string; reason: string }>;
}

const STATUS_TEXT: Record<ImportRow['status'], string> = {
  ok: 'Sẽ thêm',
  'duplicate-name': 'Trùng tên',
  'id-exists': 'Đã có, bỏ qua',
  error: 'Lỗi',
};
const STATUS_CLASS: Record<ImportRow['status'], string> = {
  ok: 'bg-emerald-50 text-emerald-800',
  'duplicate-name': 'bg-amber-50 text-amber-800',
  'id-exists': 'bg-champagne-light/60 text-ink-soft',
  error: 'bg-wine/10 text-wine',
};

/** Hộp thoại nhập khách từ file CSV: chọn file → xem trước từng dòng → chọn dòng cần thêm → nhập. Chỉ thêm mới. */
export function ImportPanel({
  guests,
  onImport,
  onClose,
}: {
  guests: AdminGuest[];
  /** Thêm các dòng đã chọn; gọi onProgress sau mỗi dòng. */
  onImport: (rows: ImportRow[], onProgress: (done: number) => void) => Promise<ImportOutcome>;
  onClose: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState('');
  const [plan, setPlan] = useState<ImportPlan | null>(null);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [outcome, setOutcome] = useState<ImportOutcome | null>(null);

  async function onFile(file: File | undefined) {
    if (!file) return;
    setOutcome(null);
    setFileName(file.name);
    const text = await file.text();
    const next = planGuestImport(text, wedding.events, guests, wedding);
    setPlan(next);
    setSelected(defaultSelection(next.rows));
  }

  function downloadSample() {
    const url = URL.createObjectURL(new Blob([sampleCsv(wedding.events)], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mau-khach-moi.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const rows = plan?.rows ?? [];
  const chosen = rows.filter((r) => selected.has(r.line) && (r.status === 'ok' || r.status === 'duplicate-name'));
  const counts = {
    ok: rows.filter((r) => r.status === 'ok').length,
    dup: rows.filter((r) => r.status === 'duplicate-name').length,
    skip: rows.filter((r) => r.status === 'id-exists').length,
    err: rows.filter((r) => r.status === 'error').length,
  };

  async function run() {
    setBusy(true);
    setProgress(0);
    try {
      const result = await onImport(chosen, setProgress);
      setOutcome(result);
      setPlan(null);
      setSelected(new Set());
    } finally {
      setBusy(false);
    }
  }

  const toggle = (line: number) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(line)) next.delete(line);
      else next.add(line);
      return next;
    });

  return (
    <Modal title="Nhập khách từ file CSV" onClose={busy ? () => undefined : onClose}>
      {outcome ? (
        <div className="space-y-3 text-[0.95rem]" data-testid="import-result">
          <p className="rounded-xl bg-emerald-50 p-3 text-emerald-900">Đã thêm {outcome.added} khách. Link riêng của từng khách đã sẵn sàng, không cần deploy lại.</p>
          {outcome.failed.length > 0 && (
            <div className="rounded-xl bg-wine/5 p-3 text-wine">
              <p className="font-medium">{outcome.failed.length} dòng chưa thêm được:</p>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
                {outcome.failed.map((f) => (
                  <li key={f.line}>Dòng {f.line} ({f.name}): {f.reason}</li>
                ))}
              </ul>
            </div>
          )}
          <div className="flex justify-end pt-2">
            <button type="button" className="btn btn-primary" onClick={onClose}>Xong</button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-sm text-ink-soft">
            Chỉ <strong>thêm khách mới</strong>, không ghi đè hay xoá khách đang có. Mã khách (guest_id) đã tồn tại sẽ bị bỏ qua; để trống guest_id thì hệ thống tự sinh. Tối đa {MAX_IMPORT_ROWS} dòng mỗi lần. Cột tuỳ chọn <code>internal_name</code> (tên đầy đủ để bạn dễ tìm, không hiện trên thiệp) giúp phân biệt hai khách trùng tên hiển thị.
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input ref={input} type="file" accept=".csv,text/csv,text/plain" className="sr-only" aria-label="Chọn file CSV" onChange={(e) => { void onFile(e.target.files?.[0]); e.target.value = ''; }} />
            <button type="button" className="btn btn-primary" onClick={() => input.current?.click()} disabled={busy}>
              <FileUp className="h-5 w-5" aria-hidden="true" /> Chọn file CSV
            </button>
            <button type="button" className="btn btn-ghost" onClick={downloadSample} disabled={busy}>
              <Download className="h-5 w-5" aria-hidden="true" /> Tải file mẫu
            </button>
          </div>
          {fileName && <p className="text-sm text-ink-soft">File: {fileName}</p>}

          {plan?.fatal && <p role="alert" className="rounded-xl bg-wine/10 p-3 text-sm text-wine">{plan.fatal}</p>}

          {rows.length > 0 && (
            <>
              <p className="text-sm" data-testid="import-summary">
                {rows.length} dòng: {counts.ok} hợp lệ · {counts.dup} trùng tên · {counts.skip} đã có · {counts.err} lỗi
              </p>
              <ul className="max-h-[42svh] space-y-2 overflow-y-auto pr-1" data-testid="import-rows">
                {rows.map((r) => {
                  const importable = r.status === 'ok' || r.status === 'duplicate-name';
                  return (
                    <li key={r.line} className="rounded-xl border border-champagne/40 bg-white/60 p-3">
                      <label className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          className="mt-0.5 h-5 w-5 shrink-0 accent-[#6e0e27]"
                          checked={importable && selected.has(r.line)}
                          disabled={!importable || busy}
                          onChange={() => toggle(r.line)}
                          aria-label={`Thêm dòng ${r.line}: ${r.form.displayName || '(chưa có tên)'}`}
                        />
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center gap-2">
                            <strong className="break-words">{r.form.displayName || '(chưa có tên)'}</strong>
                            <span className={`rounded-full px-2 py-0.5 text-xs ${STATUS_CLASS[r.status]}`}>{STATUS_TEXT[r.status]}</span>
                          </span>
                          {r.form.internalName && <span className="block text-xs text-ink-soft">Tên nội bộ: {r.form.internalName}</span>}
                          <span className="block text-xs text-ink-soft">Dòng {r.line}{r.id ? ` · ${r.id}` : ''}</span>
                          {r.messages.map((m) => (
                            <span key={m} className="block text-xs text-ink-soft">{m}</span>
                          ))}
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
              {busy && <p className="text-sm text-ink-soft" role="status">Đang thêm… {progress}/{chosen.length}</p>}
              <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>Huỷ</button>
                <button type="button" className="btn btn-primary" onClick={() => void run()} disabled={busy || chosen.length === 0}>
                  {busy ? 'Đang nhập…' : `Nhập ${chosen.length} khách`}
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </Modal>
  );
}
