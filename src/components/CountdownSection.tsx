import { wedding } from '../config/wedding';
import { useNow } from '../hooks/useNow';
import { formatShortDate, formatWeekday, getCountdown, pad2, pickCountdownTarget } from '../lib/date';
import { visibleEvents } from '../lib/events';
import type { Guest } from '../types';
import { MonthCalendar } from './MonthCalendar';
import { Reveal } from './Reveal';
import { SectionHeading } from './SectionHeading';

export function CountdownSection({ guest }: { guest: Guest | null }) {
  const t = wedding.texts.countdown;
  const now = useNow(1000);
  // Đếm tới sự kiện sớm nhất chưa diễn ra trong lịch của CHÍNH khách này
  const events = visibleEvents(wedding.events, guest).filter((e) => e.status === 'confirmed');
  const { target, event } = pickCountdownTarget(guest ? events : events.filter((e) => e.id === 'ceremony'), now, wedding);
  const cd = getCountdown(target, now);
  const untilLabel = event && t.untilEvent
    ? t.untilEvent
        .replace('{event}', event.title)
        .replace('{time}', event.time)
        .replace('{date}', `${formatWeekday(event.date, wedding)}, ${formatShortDate(event.date)}`)
    : null;

  const units = [
    { label: t.days, value: String(cd.days) },
    { label: t.hours, value: pad2(cd.hours) },
    { label: t.minutes, value: pad2(cd.minutes) },
    { label: t.seconds, value: pad2(cd.seconds) },
  ];

  return (
    <section id="countdown" aria-labelledby="countdown-title" className="section bg-wine text-ivory">
      <div className="section-inner">
        <SectionHeading id="countdown-title" light eyebrow="Ngày vui" title={cd.done ? t.done : t.title} subtitle={cd.done ? t.doneSub : t.subtitle} />
        {!cd.done && untilLabel && <p className="-mt-8 mb-10 text-center text-sm text-champagne-light" data-testid="countdown-target">{untilLabel}</p>}
        {!cd.done && (
          <Reveal>
            <div role="timer" aria-label={`Còn ${cd.days} ngày ${cd.hours} giờ ${cd.minutes} phút`} className="mx-auto grid max-w-2xl grid-cols-4 gap-2.5 sm:gap-5">
              {units.map((u) => (
                <div key={u.label} className="rounded-2xl border border-champagne-light/40 bg-white/5 px-1 py-5 text-center sm:py-7">
                  <p className="font-serif text-[clamp(1.9rem,8vw,3.6rem)] leading-none tabular-nums" data-testid={`cd-${u.label}`}>{u.value}</p>
                  <p className="mt-2 text-[0.62rem] uppercase tracking-[0.2em] text-champagne-light sm:text-xs">{u.label}</p>
                </div>
              ))}
            </div>
          </Reveal>
        )}
        <MonthCalendar guest={guest} />
      </div>
    </section>
  );
}
