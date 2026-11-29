import { CalendarPlus, Download } from 'lucide-react';
import { wedding } from '../config/wedding';
import { buildIcs, downloadTextFile, googleCalendarUrl } from '../lib/ics';
import type { WeddingEvent } from '../types';

/** Nút thêm lịch: Google Calendar (cho sự kiện chính) và tải .ics (toàn bộ sự kiện khách được thấy). */
export function CalendarButtons({ events }: { events: WeddingEvent[] }) {
  if (events.length === 0) return null;
  const t = wedding.texts.calendar;
  const names = `${wedding.couple.groom.displayName} & ${wedding.couple.bride.displayName}`;
  const title = t.title.replace('{names}', names);
  const main = events.find((e) => e.id === 'ceremony') ?? events[0];

  return (
    <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
      <a href={googleCalendarUrl(main, wedding, title)} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
        <CalendarPlus className="h-4 w-4" aria-hidden="true" /> {t.google}
      </a>
      <button type="button" className="btn btn-ghost" onClick={() => downloadTextFile('thiep-cuoi.ics', buildIcs(events, wedding, title), 'text/calendar;charset=utf-8')}>
        <Download className="h-4 w-4" aria-hidden="true" /> {t.ics}
      </button>
    </div>
  );
}
