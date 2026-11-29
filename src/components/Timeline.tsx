import { Clock, MapPin } from 'lucide-react';
import { wedding } from '../config/wedding';
import { formatLongDate } from '../lib/date';
import { groupByDate, hasPendingEvents, visibleEvents } from '../lib/events';
import { venueOf } from '../lib/venues';
import type { Guest } from '../types';
import { CalendarButtons } from './CalendarButtons';
import { Reveal } from './Reveal';
import { SectionHeading } from './SectionHeading';

interface Props {
  guest: Guest | null;
  includeDrafts?: boolean;
}

export function Timeline({ guest, includeDrafts = false }: Props) {
  const t = wedding.texts.timeline;
  const events = visibleEvents(wedding.events, guest, includeDrafts);
  const confirmed = events.filter((e) => e.status === 'confirmed');
  const days = groupByDate(events);
  const showPending = !includeDrafts && hasPendingEvents(wedding.events, guest);

  return (
    <section id="timeline" aria-labelledby="timeline-title" className="section bg-cream/60">
      <div className="section-inner">
        <SectionHeading id="timeline-title" eyebrow="Lịch trình" title={t.title} subtitle={t.subtitle} />
        {!guest && <p className="mx-auto mb-10 max-w-xl rounded-xl border border-dashed border-champagne/70 px-4 py-3 text-center text-sm text-ink-soft">{t.generalNote}</p>}
        {events.length === 0 ? (
          <p className="text-center text-ink-soft">{t.empty}</p>
        ) : (
          <div className="mx-auto max-w-2xl space-y-12">
            {days.map(({ date, items }) => (
              <div key={date}>
                <Reveal>
                  <h3 className="mb-6 text-center font-serif text-2xl text-wine md:text-3xl">{formatLongDate(date, wedding)}</h3>
                </Reveal>
                <ul className="space-y-4">
                  {items.map((e, i) => (
                    <li key={e.id}>
                      <Reveal delay={i * 100}>
                        <article className={`card flex gap-4 p-5 md:gap-6 md:p-7 ${e.status === 'draft' ? 'border-dashed opacity-80' : ''}`}>
                          <div className="flex w-[4.2rem] shrink-0 flex-col items-center justify-start border-r border-champagne/40 pr-4 text-center md:w-24 md:pr-6">
                            <Clock className="mb-1 h-4 w-4 text-champagne" aria-hidden="true" />
                            <p className="font-serif text-2xl leading-none text-wine md:text-3xl">{e.time === '00:00' ? '—' : e.time}</p>
                          </div>
                          <div className="min-w-0">
                            <h4 className="text-2xl text-ink">{e.title}</h4>
                            {e.status === 'draft' && <p className="mt-1 inline-block rounded-full bg-champagne-light px-2.5 py-0.5 text-[0.7rem] text-ink">{t.draftBadge}</p>}
                            {e.description && <p className="mt-1.5 text-sm text-ink-soft">{e.description}</p>}
                            {!guest && <p className="mt-1 inline-block rounded-full bg-blush/70 px-2.5 py-0.5 text-[0.7rem] text-ink">{wedding.texts.hosts[e.audience]}</p>}
                            {venueOf(e, wedding) && (
                              <p className="mt-2 flex items-start gap-1.5 text-[0.82rem] text-ink-soft">
                                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-champagne-dark" aria-hidden="true" />
                                <span>{venueOf(e, wedding)!.name} · {venueOf(e, wedding)!.address}</span>
                              </p>
                            )}
                          </div>
                        </article>
                      </Reveal>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            {showPending && <p className="rounded-xl border border-dashed border-champagne/70 px-4 py-3 text-center text-sm text-ink-soft">{t.pendingNote}</p>}
          </div>
        )}
        {wedding.featureFlags.calendarButtons && <CalendarButtons events={confirmed} />}
      </div>
    </section>
  );
}
