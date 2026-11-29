import { ChevronDown } from 'lucide-react';
import { wedding } from '../config/wedding';
import { eventDates, formatHeroDate } from '../lib/date';
import { heroMessage } from '../lib/message';
import { visibleEvents } from '../lib/events';
import { brideFirst, venuesFor } from '../lib/venues';
import type { Guest } from '../types';
import { HeartMark } from './HeartMark';
import { ShareButton } from './ShareButton';

export function Hero({ guest, includeDrafts = false }: { guest: Guest | null; includeDrafts?: boolean }) {
  const { couple, heroImage, heroImageSecondary } = wedding;
  const first = brideFirst(guest) ? couple.bride : couple.groom;
  const second = brideFirst(guest) ? couple.groom : couple.bride;
  // Địa điểm đầu tiên khách được mời (trang chung: không hiện địa chỉ cụ thể vì có hai nhà)
  // Ngày hiển thị = ngày trong lịch của CHÍNH khách này (nhà trai 20/12, nhà gái 19/12; trang chung hiện cả hai)
  const guestEvents = visibleEvents(wedding.events, guest);
  const heroDate = formatHeroDate(eventDates(guestEvents, wedding), wedding);
  const invitation = heroMessage(guest, guestEvents, wedding);
  const venue = guest ? venuesFor(visibleEvents(wedding.events, guest, includeDrafts), wedding)[0]?.venue : undefined;
  const t = wedding.texts.hero;
  const delay = (ms: number) => ({ '--d': `${ms}ms` }) as React.CSSProperties;

  return (
    <section id="home" aria-labelledby="hero-title" className="relative overflow-hidden px-5 pb-16 pt-6 md:px-8 lg:pb-24 lg:pt-10">
      <div aria-hidden="true" className="pointer-events-none absolute -left-24 top-24 h-72 w-72 rounded-full bg-blush/60 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 bottom-10 h-80 w-80 rounded-full bg-champagne-light/60 blur-3xl" />

      <div className="relative mx-auto grid max-w-6xl items-center gap-10 lg:min-h-[calc(100svh-6rem)] lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
        {/* Ảnh: mobile hiện trước, desktop nằm bên phải */}
        <div className="hero-arch order-1 mx-auto w-full max-w-[22rem] sm:max-w-sm lg:order-2 lg:max-w-md">
          <div className={`relative ${heroImageSecondary ? 'aspect-[5/6]' : ''}`}>
            {/* Khung vàng mảnh lệch phía sau */}
            <div aria-hidden="true" className="absolute left-[6%] top-[3%] h-[86%] w-[70%] -rotate-[8deg] rounded-2xl border border-champagne/80" />
            <img
              id="hero-photo-main"
              src={heroImage.src}
              alt={heroImage.alt}
              width={heroImage.width}
              height={heroImage.height}
              fetchPriority="high"
              decoding="async"
              className={`block aspect-[4/5] rounded-2xl border-[6px] border-ivory object-cover object-top shadow-[0_30px_60px_-30px_rgb(58_47_42/.5)] ${
                heroImageSecondary ? 'absolute left-0 top-0 w-[74%] -rotate-[4deg]' : 'relative w-full'
              }`}
            />
            {heroImageSecondary && (
              <img
                id="hero-photo-secondary"
                src={heroImageSecondary.src}
                alt={heroImageSecondary.alt}
                width={heroImageSecondary.width}
                height={heroImageSecondary.height}
                decoding="async"
                className="absolute bottom-0 right-0 block aspect-[4/5] w-[58%] rotate-[5deg] rounded-2xl border-[6px] border-ivory object-cover object-top shadow-[0_26px_50px_-24px_rgb(58_47_42/.6)]"
              />
            )}
          </div>
        </div>

        <div className="order-2 text-center lg:order-1 lg:text-left">
          <p className="hero-anim eyebrow" style={delay(150)}>{t.eyebrow}</p>
          <h1 id="hero-title" className="mt-5 font-serif text-[clamp(3.1rem,13vw,6.4rem)] font-medium leading-[0.95] text-ink">
            <span className="hero-anim block" style={delay(300)}>{first.displayName}</span>
            <span className="hero-anim my-2 flex justify-center text-[0.5em] text-wine lg:justify-start" style={delay(450)} aria-hidden="true">
              <HeartMark className="h-[1em] w-[1em] drop-shadow-sm" />
            </span>
            <span className="sr-only"> và </span>
            <span className="hero-anim block" style={delay(600)}>{second.displayName}</span>
          </h1>

          <div className="hero-anim mx-auto mt-8 flex max-w-sm items-center justify-center gap-4 lg:mx-0 lg:justify-start" style={delay(800)}>
            <span className="h-px flex-1 bg-champagne/70 lg:max-w-12" />
            <p className="font-serif text-xl tracking-[0.18em] text-ink md:text-2xl">
              {heroDate}
            </p>
            <span className="h-px flex-1 bg-champagne/70 lg:hidden" />
          </div>
          {venue && (
            <p className="hero-anim mt-4 text-base font-medium leading-snug text-ink md:text-lg" style={delay(900)}>
              {venue.name} · {venue.address}
            </p>
          )}
          <p className="hero-anim mx-auto mt-6 max-w-lg text-balance text-[0.97rem] text-ink-soft lg:mx-0" style={delay(1000)}>{invitation}</p>

          <div className="hero-anim mt-8 flex flex-wrap items-center justify-center gap-3 lg:justify-start" style={delay(1100)}>
            <a href="#invitation" className="btn btn-primary">{t.cta}</a>
            {wedding.featureFlags.shareButton && <ShareButton />}
          </div>
        </div>
      </div>

      <a href="#invitation" aria-label={t.scrollHint} className="hero-anim mx-auto mt-12 hidden w-fit flex-col items-center gap-1 text-[0.7rem] uppercase tracking-[0.3em] text-champagne-dark lg:flex" style={delay(1300)}>
        {t.scrollHint}
        <ChevronDown className="h-4 w-4 animate-bounce motion-reduce:animate-none" aria-hidden="true" />
      </a>
    </section>
  );
}
