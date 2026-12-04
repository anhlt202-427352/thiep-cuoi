import { CheckCircle2, TriangleAlert } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { wedding } from '../config/wedding';
import { shouldAnimateTicker, tickerItems } from '../lib/ticker';
import { loadWishes, sendWish } from '../services/guestbookService';
import type { Guest, GuestbookEntry } from '../types';
import { Reveal } from './Reveal';
import { SectionHeading } from './SectionHeading';
import { WishTicker } from './WishTicker';

interface Props {
  guest: Guest | null;
  token: string | null;
}

type LoadState = 'loading' | 'ready' | 'error';

export function Guestbook({ guest, token }: Props) {
  const t = wedding.texts.guestbook;
  const cfg = wedding.guestbook;
  const [wishes, setWishes] = useState<GuestbookEntry[]>([]);
  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [reloadKey, setReloadKey] = useState(0);
  const [visible, setVisible] = useState(cfg.initialVisible);
  const [showAll, setShowAll] = useState(false);
  const [name, setName] = useState(guest?.displayName ?? '');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState(''); // ô bẫy bot
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadWishes()
      .then((list) => {
        if (cancelled) return;
        setWishes(list);
        setLoadState('ready');
      })
      .catch(() => {
        if (!cancelled) setLoadState('error');
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const animate = shouldAnimateTicker(wishes.length, cfg.tickerMinCount);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      const { entry, pendingApproval } = await sendWish({ name, message, website }, token ?? undefined);
      if (entry) setWishes((prev) => [entry, ...prev]);
      setMessage('');
      setFeedback({ kind: 'ok', text: pendingApproval ? `${t.success} ${t.pendingNote}` : t.success });
    } catch (err) {
      setFeedback({ kind: 'error', text: err instanceof Error ? err.message : 'Chưa gửi được lời chúc.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section id="guestbook" aria-labelledby="guestbook-title" className="section bg-cream/60">
      <div className="section-inner max-w-4xl">
        <SectionHeading id="guestbook-title" eyebrow="Lưu bút" title={t.title} subtitle={t.subtitle} />
        <div className="grid items-start gap-8 md:grid-cols-[1fr_1.1fr]">
          <Reveal>
            <form onSubmit={onSubmit} noValidate className="card space-y-4 p-5 md:p-7">
              <div>
                <label htmlFor="wish-name" className="mb-1.5 block text-sm font-medium">{t.name}</label>
                <input id="wish-name" className="field" value={name} maxLength={cfg.nameMaxLength} onChange={(e) => setName(e.target.value)} autoComplete="name" />
              </div>
              <div>
                <label htmlFor="wish-message" className="mb-1.5 block text-sm font-medium">{t.message}</label>
                <textarea id="wish-message" className="field min-h-32 resize-y" rows={5} maxLength={cfg.messageMaxLength} value={message} onChange={(e) => setMessage(e.target.value)} placeholder={t.messagePlaceholder} />
                <p className="mt-1 text-right text-xs text-ink-soft">{message.length}/{cfg.messageMaxLength}</p>
              </div>
              {/* Ô bẫy bot: ẩn với người dùng thật */}
              <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
                <label>Website<input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} /></label>
              </div>
              <button type="submit" disabled={busy} className="btn btn-primary w-full">{busy ? t.sending : t.submit}</button>
              <div aria-live="polite">
                {feedback && (
                  <p role={feedback.kind === 'error' ? 'alert' : 'status'} className={`flex items-start gap-2 rounded-xl px-4 py-3 text-sm ${feedback.kind === 'ok' ? 'bg-sage/20 text-ink' : 'bg-wine/10 text-wine'}`}>
                    {feedback.kind === 'ok' ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> : <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />}
                    <span>{feedback.text}</span>
                  </p>
                )}
              </div>
            </form>
          </Reveal>

          <Reveal delay={120}>
            <div>
              {loadState === 'loading' && <p className="py-8 text-center text-sm text-ink-soft">{t.loading}</p>}
              {loadState === 'error' && (
                <p className="py-8 text-center text-sm text-ink-soft">
                  {t.loadError}{' '}
                  <button type="button" className="text-wine underline" onClick={() => { setLoadState('loading'); setReloadKey((k) => k + 1); }}>{wedding.texts.errors.retry}</button>
                </p>
              )}
              {loadState === 'ready' && wishes.length === 0 && <p className="py-8 text-center text-sm text-ink-soft">{t.empty}</p>}
              {loadState === 'ready' && wishes.length > 0 && (
                <>
                  {animate && !showAll ? (
                    <>
                      <WishTicker wishes={tickerItems(wishes, cfg.tickerMax)} />
                      <button type="button" onClick={() => setShowAll(true)} className="btn btn-ghost mx-auto mt-3 flex">{t.viewAll} ({wishes.length})</button>
                    </>
                  ) : (
                    <>
                      <ul className="space-y-3" data-testid="wish-list">
                        {wishes.slice(0, visible).map((w) => (
                          <li key={w.id} className="card flex gap-3.5 p-4 md:p-5">
                            <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blush font-serif text-xl text-wine">{w.name.trim().charAt(0).toUpperCase()}</span>
                            <div className="min-w-0">
                              {/* React tự escape nội dung → không thể chèn mã độc (XSS) */}
                              <p className="font-medium">{w.name}</p>
                              <p className="mt-1 whitespace-pre-line break-words text-[0.93rem] text-ink-soft">{w.message}</p>
                            </div>
                          </li>
                        ))}
                      </ul>
                      {wishes.length > visible && (
                        <button type="button" onClick={() => setVisible((v) => v + cfg.initialVisible)} className="btn btn-ghost mx-auto mt-5 flex">{t.showMore}</button>
                      )}
                      {animate && (
                        <button type="button" onClick={() => setShowAll(false)} className="btn btn-ghost mx-auto mt-3 flex">{t.viewTicker}</button>
                      )}
                    </>
                  )}
                </>
              )}
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
