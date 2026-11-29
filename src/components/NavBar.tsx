import { Menu, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { wedding } from '../config/wedding';
import type { SectionKey } from '../types';
import { HeartMark } from './HeartMark';
import { MusicToggle } from './MusicToggle';

interface Props {
  sections: SectionKey[];
}

const DESKTOP_KEYS: SectionKey[] = ['timeline', 'venue', 'gallery', 'rsvp', 'guestbook'];

export function NavBar({ sections }: Props) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const t = wedding.texts;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const desktop = sections.filter((s) => DESKTOP_KEYS.includes(s));

  return (
    <header className={`sticky top-0 z-40 transition-all ${scrolled || open ? 'bg-ivory/90 shadow-[0_1px_0_rgb(185_154_98/.3)] backdrop-blur' : 'bg-transparent'}`}>
      <nav aria-label="Điều hướng chính" className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 md:px-8">
        <a href="#home" className="font-serif text-2xl tracking-wide text-wine" onClick={() => setOpen(false)}>
          {t.brandInitials.first}
          <HeartMark className="mx-1.5 inline-block h-[0.55em] w-[0.55em] align-[0.05em]" />
          {t.brandInitials.second}
        </a>
        <ul className="hidden items-center gap-7 lg:flex">
          {desktop.map((key) => (
            <li key={key}>
              <a href={`#${key}`} className="text-[0.82rem] tracking-wide text-ink-soft transition hover:text-wine">
                {t.nav[key]}
              </a>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-2">
          {wedding.featureFlags.music && <MusicToggle />}
          <button
            type="button"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-champagne/60 text-ink transition hover:bg-champagne-light/60 lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? 'Đóng menu' : 'Mở menu'}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      </nav>
      {open && (
        <div id="mobile-menu" className="border-t border-champagne/30 bg-ivory px-4 pb-5 pt-2 lg:hidden">
          <ul className="mx-auto grid max-w-md grid-cols-2 gap-x-4">
            {sections.map((key) => (
              <li key={key}>
                <a href={`#${key}`} onClick={() => setOpen(false)} className="flex min-h-11 items-center border-b border-champagne/20 text-[0.92rem] text-ink hover:text-wine">
                  {t.nav[key]}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </header>
  );
}
