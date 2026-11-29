import { CheckCircle2, Minus, Plus, TriangleAlert } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { wedding } from '../config/wedding';
import { sendRsvp } from '../services/rsvpService';
import type { Guest, RSVP, RSVPStatus } from '../types';
import { Reveal } from './Reveal';
import { SectionHeading } from './SectionHeading';

interface Props {
  guest: Guest | null;
  initialRsvp: RSVP | null;
  /** Chỉ có giá trị khi khách mở link cá nhân */
  token: string | null;
}

type Choice = Exclude<RSVPStatus, 'pending'>;

export function Rsvp({ guest, initialRsvp, token }: Props) {
  const t = wedding.texts.rsvp;
  const [saved, setSaved] = useState<RSVP | null>(initialRsvp && (initialRsvp.status === 'attending' || initialRsvp.status === 'declined') ? initialRsvp : null);
  const [status, setStatus] = useState<Choice | null>(saved ? (saved.status as Choice) : null);
  const [count, setCount] = useState(saved && saved.attendeeCount > 0 ? saved.attendeeCount : 1);
  const [note, setNote] = useState(saved?.note ?? '');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  const Heading = <SectionHeading id="rsvp-title" eyebrow="Xác nhận" title={t.title} subtitle={t.subtitle} />;

  if (!guest || !token) {
    return (
      <section id="rsvp" aria-labelledby="rsvp-title" className="section">
        <div className="section-inner max-w-2xl">
          {Heading}
          <Reveal>
            <div className="card px-6 py-10 text-center">
              <h3 className="text-2xl text-wine">{t.needLinkTitle}</h3>
              <p className="mx-auto mt-3 max-w-md text-[0.95rem] text-ink-soft">{t.needLinkText}</p>
            </div>
          </Reveal>
        </div>
      </section>
    );
  }

  const locked = Boolean(saved) && !wedding.rsvp.allowUpdate;
  const options: Array<{ value: Choice; label: string }> = [
    { value: 'attending', label: t.attending },
    { value: 'declined', label: t.declined },
  ];
  const summaryLabel = saved ? options.find((o) => o.value === saved.status)?.label : '';

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!status || !token) return;
    setBusy(true);
    setMessage(null);
    try {
      const result = await sendRsvp(token, { status, attendeeCount: status === 'declined' ? 0 : count, note });
      setSaved(result);
      setCount(result.attendeeCount > 0 ? result.attendeeCount : 1);
      setMessage({ kind: 'ok', text: result.status === 'declined' ? t.successDeclined : t.success });
    } catch (err) {
      setMessage({ kind: 'error', text: err instanceof Error && err.name === 'ServiceError' ? err.message : t.error });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section id="rsvp" aria-labelledby="rsvp-title" className="section">
      <div className="section-inner max-w-2xl">
        {Heading}
        <Reveal>
          <div className="card px-5 py-8 md:px-10 md:py-10">
            {saved && (
              <p className="mb-6 rounded-xl bg-blush/60 px-4 py-3 text-center text-sm text-ink" data-testid="rsvp-summary">
                {t.alreadyResponded}: <strong>{summaryLabel}</strong>
                {saved.attendeeCount > 0 && <> · {saved.attendeeCount} người</>}
                <span className="mt-0.5 block text-xs text-ink-soft">
                  {t.lastUpdated}: {new Date(saved.updatedAt).toLocaleString('vi-VN', { timeZone: wedding.wedding.timezone })}
                </span>
              </p>
            )}

            {locked ? (
              <p className="text-center text-sm text-ink-soft">{t.locked}</p>
            ) : (
              <form onSubmit={onSubmit} noValidate>
                <fieldset className="space-y-2.5">
                  <legend className="sr-only">{t.title}</legend>
                  {options.map((o) => (
                    <label key={o.value} className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 transition ${status === o.value ? 'border-wine bg-blush/50' : 'border-champagne/50 bg-ivory hover:bg-champagne-light/30'}`}>
                      <input type="radio" name="rsvp-status" value={o.value} checked={status === o.value} onChange={() => setStatus(o.value)} className="h-5 w-5 accent-[var(--color-wine)]" />
                      <span className="text-[0.95rem]">{o.label}</span>
                    </label>
                  ))}
                </fieldset>

                {status && status !== 'declined' && (
                  <div className="mt-6">
                    <p id="count-label" className="mb-2 text-sm font-medium">{t.attendeeCount}</p>
                    {guest.maxAttendees > 1 ? (
                      <div className="flex items-center gap-4">
                        <button type="button" aria-label="Giảm số người" onClick={() => setCount((c) => Math.max(1, c - 1))} disabled={count <= 1} className="flex h-11 w-11 items-center justify-center rounded-full border border-champagne disabled:opacity-40"><Minus className="h-4 w-4" aria-hidden="true" /></button>
                        <output aria-labelledby="count-label" className="min-w-8 text-center font-serif text-3xl" data-testid="rsvp-count">{count}</output>
                        <button type="button" aria-label="Tăng số người" onClick={() => setCount((c) => Math.min(guest.maxAttendees, c + 1))} disabled={count >= guest.maxAttendees} className="flex h-11 w-11 items-center justify-center rounded-full border border-champagne disabled:opacity-40"><Plus className="h-4 w-4" aria-hidden="true" /></button>
                      </div>
                    ) : (
                      <p className="text-[0.95rem] text-ink-soft">1 người</p>
                    )}
                  </div>
                )}

                <div className="mt-6">
                  <label htmlFor="rsvp-note" className="mb-2 block text-sm font-medium">{t.note}</label>
                  <textarea id="rsvp-note" className="field min-h-24 resize-y" rows={3} maxLength={wedding.rsvp.noteMaxLength} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t.notePlaceholder} />
                  <p className="mt-1 text-right text-xs text-ink-soft">{note.length}/{wedding.rsvp.noteMaxLength}</p>
                </div>

                <button type="submit" disabled={!status || busy} className="btn btn-primary mt-6 w-full">
                  {busy ? t.saving : saved ? t.update : t.submit}
                </button>
              </form>
            )}

            <div aria-live="polite">
              {message && (
                <p className={`mt-5 flex items-start gap-2 rounded-xl px-4 py-3 text-sm ${message.kind === 'ok' ? 'bg-sage/20 text-ink' : 'bg-wine/10 text-wine'}`} role={message.kind === 'error' ? 'alert' : 'status'}>
                  {message.kind === 'ok' ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> : <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />}
                  <span>{message.text}</span>
                </p>
              )}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
