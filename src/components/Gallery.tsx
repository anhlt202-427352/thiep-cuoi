import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { wedding } from '../config/wedding';
import { SectionHeading } from './SectionHeading';

export function Gallery() {
  const items = wedding.gallery;
  const t = wedding.texts.gallery;
  const [active, setActive] = useState<number | null>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const trackRef = useRef<HTMLUListElement | null>(null);

  if (items.length === 0) return null;

  // Bấm mũi tên: trượt khoảng 80% bề rộng khung (chỉ hiện trên màn hình rộng)
  function scrollBy(direction: 1 | -1) {
    const el = trackRef.current;
    if (el) el.scrollBy({ left: direction * el.clientWidth * 0.8, behavior: 'smooth' });
  }

  return (
    <section id="gallery" aria-labelledby="gallery-title" className="section bg-cream/60">
      <div className="section-inner">
        <SectionHeading id="gallery-title" eyebrow="Khoảnh khắc" title={t.title} subtitle={t.subtitle} />
      </div>
      <div className="relative mx-auto max-w-6xl">
        <ul
          ref={trackRef}
          aria-label={t.title}
          className="flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth px-5 pb-4 [scrollbar-width:none] md:gap-5 md:px-8 [&::-webkit-scrollbar]:hidden"
        >
          {items.map((img, i) => (
            <li key={img.src} className="shrink-0 snap-center first:ml-0 md:snap-start">
              <button
                type="button"
                onClick={(e) => {
                  openerRef.current = e.currentTarget;
                  setActive(i);
                }}
                aria-label={`Xem ảnh lớn: ${img.alt} (${i + 1}/${items.length})`}
                className="group relative block overflow-hidden rounded-2xl border border-champagne/30 bg-cream shadow-[0_16px_30px_-22px_rgb(58_31_36/.5)]"
              >
                <img
                  src={img.src}
                  alt={img.alt}
                  width={img.width}
                  height={img.height}
                  loading="lazy"
                  decoding="async"
                  className="block h-[22rem] w-auto max-w-none transition duration-700 group-hover:scale-[1.03] md:h-[30rem]"
                />
              </button>
            </li>
          ))}
        </ul>
        <button type="button" aria-label={t.prev} onClick={() => scrollBy(-1)} className="absolute left-3 top-1/2 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-ivory/90 text-wine shadow-lg hover:bg-ivory md:flex">
          <ChevronLeft className="h-6 w-6" aria-hidden="true" />
        </button>
        <button type="button" aria-label={t.next} onClick={() => scrollBy(1)} className="absolute right-3 top-1/2 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-ivory/90 text-wine shadow-lg hover:bg-ivory md:flex">
          <ChevronRight className="h-6 w-6" aria-hidden="true" />
        </button>
      </div>
      <p className="mt-2 text-center text-xs tracking-wide text-ink-soft">{t.swipeHint}</p>
      {active !== null && (
        <Lightbox
          index={active}
          onIndex={setActive}
          onClose={() => {
            setActive(null);
            openerRef.current?.focus();
          }}
        />
      )}
    </section>
  );
}

function Lightbox({ index, onIndex, onClose }: { index: number; onIndex: (i: number) => void; onClose: () => void }) {
  const items = wedding.gallery;
  const t = wedding.texts.gallery;
  const img = items[index];
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const touchX = useRef<number | null>(null);

  const go = useCallback((delta: number) => onIndex((index + delta + items.length) % items.length), [index, items.length, onIndex]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === 'ArrowRight') go(1);
    };
    window.addEventListener('keydown', onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [go, onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Album ảnh, ảnh ${index + 1} trên ${items.length}`}
      className="fixed inset-0 z-[60] flex flex-col bg-ink/95 text-ivory"
      onClick={onClose}
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
      }}
    >
      <div className="flex items-center justify-between px-4 py-3" onClick={(e) => e.stopPropagation()}>
        <p className="text-sm text-champagne-light">{index + 1} / {items.length}</p>
        <button ref={closeRef} type="button" onClick={onClose} aria-label={t.close} className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 hover:bg-white/20">
          <X className="h-6 w-6" aria-hidden="true" />
        </button>
      </div>
      <div className="relative flex min-h-0 flex-1 items-center justify-center px-2 md:px-16">
        <button type="button" aria-label={t.prev} onClick={(e) => { e.stopPropagation(); go(-1); }} className="absolute left-1 z-10 flex h-12 w-12 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 md:left-4">
          <ChevronLeft className="h-6 w-6" aria-hidden="true" />
        </button>
        <img src={img.src} alt={img.alt} className="max-h-full max-w-full rounded-lg object-contain" onClick={(e) => e.stopPropagation()} />
        <button type="button" aria-label={t.next} onClick={(e) => { e.stopPropagation(); go(1); }} className="absolute right-1 z-10 flex h-12 w-12 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 md:right-4">
          <ChevronRight className="h-6 w-6" aria-hidden="true" />
        </button>
      </div>
      <div className="px-4 pb-6 pt-3 text-center" onClick={(e) => e.stopPropagation()}>
        {img.caption && <p className="font-serif text-xl">{img.caption}</p>}
      </div>
    </div>
  );
}
