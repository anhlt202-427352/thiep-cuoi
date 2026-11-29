import { wedding } from '../config/wedding';
import { eventDates, formatFooterDate } from '../lib/date';
import { visibleEvents } from '../lib/events';
import { brideFirst } from '../lib/venues';
import type { Guest } from '../types';
import { FitLine } from './FitLine';
import { HeartMark } from './HeartMark';
import { Divider } from './Ornaments';

export function Footer({ guest }: { guest: Guest | null }) {
  const { couple } = wedding;
  const first = brideFirst(guest) ? couple.bride : couple.groom;
  const second = brideFirst(guest) ? couple.groom : couple.bride;
  const t = wedding.texts.footer;
  return (
    <footer className="bg-wine px-5 py-16 text-center text-ivory">
      <p className="mx-auto max-w-md text-[0.95rem] text-champagne-light">{t.thanks}</p>
      <Divider className="my-7 !text-champagne-light" />
      <p className="font-serif text-4xl md:text-5xl">
        <FitLine>
          {first.displayName}
          <HeartMark className="mx-2.5 inline-block h-[0.5em] w-[0.5em] align-[0.08em] text-champagne-light" />
          {second.displayName}
        </FitLine>
      </p>
      <p className="mt-4 text-sm tracking-[0.2em] text-champagne-light">{formatFooterDate(eventDates(visibleEvents(wedding.events, guest), wedding), wedding)}</p>
      {couple.hashtag && <p className="mt-2 text-sm text-champagne-light">{couple.hashtag}</p>}
      <p className="mt-6 font-serif text-xl italic">{t.signature}</p>
    </footer>
  );
}
