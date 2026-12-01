import { useRef, useState } from 'react';
import { TEMPLATE_VARIABLES, templateProblems } from '../../lib/guestAdmin';

/** Soạn mẫu tin nhắn (dùng cho cả mẫu mặc định và tin riêng từng khách) kèm xem trước. */
export function MessageEditor({
  value,
  onChange,
  preview,
  rows = 5,
  id,
}: {
  value: string;
  onChange: (next: string) => void;
  /** Tin nhắn sau khi thay biến, để xem trước */
  preview: string;
  rows?: number;
  id: string;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [showVars, setShowVars] = useState(false);
  const problems = templateProblems(value);

  function insert(name: string) {
    const el = ref.current;
    const token = `{{${name}}}`;
    if (!el) return onChange(value + token);
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const next = value.slice(0, start) + token + value.slice(end);
    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + token.length, start + token.length);
    });
  }

  return (
    <div>
      <textarea
        id={id}
        ref={ref}
        rows={rows}
        maxLength={1000}
        className="field min-h-28 resize-y text-[0.95rem] leading-relaxed"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        spellCheck={false}
      />
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button type="button" className="text-sm text-wine underline underline-offset-2" onClick={() => setShowVars((v) => !v)} aria-expanded={showVars}>
          {showVars ? 'Ẩn các biến' : 'Chèn biến'}
        </button>
        {showVars &&
          TEMPLATE_VARIABLES.map((v) => (
            <button key={v.name} type="button" title={v.hint} onClick={() => insert(v.name)} className="rounded-full border border-champagne/60 bg-white px-3 py-1.5 font-mono text-xs hover:bg-champagne-light/60">
              {`{{${v.name}}}`}
            </button>
          ))}
      </div>
      {problems.length > 0 && (
        <ul className="mt-2 space-y-1 text-sm text-champagne-dark" role="status">
          {problems.map((p) => <li key={p}>⚠ {p}</li>)}
        </ul>
      )}
      <p className="mt-3 text-xs uppercase tracking-wider text-ink-soft">Xem trước</p>
      <p className="mt-1 whitespace-pre-wrap break-words rounded-xl border border-dashed border-champagne/60 bg-white/60 px-3.5 py-3 text-[0.92rem] leading-relaxed text-ink" data-testid="message-preview">{preview}</p>
    </div>
  );
}
