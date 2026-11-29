import { wedding } from '../config/wedding';
import { eventDates } from '../lib/date';
import { visibleEvents } from '../lib/events';
import type { Guest } from '../types';
import { HeartMark } from './HeartMark';
import { Reveal } from './Reveal';

/**
 * Lịch tháng của ngày cưới: các ngày trong lịch của CHÍNH khách này được đánh dấu bằng trái tim
 * (khách nhà trai: 20/12, khách nhà gái: 19/12, trang chung: cả hai ngày). Tuần bắt đầu từ Thứ Hai.
 */
export function MonthCalendar({ guest }: { guest: Guest | null }) {
  const t = wedding.texts.countdown;
  const dates = eventDates(visibleEvents(wedding.events, guest), wedding);
  const [year, month] = dates[0].split('-').map(Number);
  const marked = new Set(dates.filter((d) => d.startsWith(`${dates[0].slice(0, 7)}-`)).map((d) => Number(d.slice(8))));

  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  // getUTCDay: 0 = Chủ Nhật → đổi sang 0 = Thứ Hai
  const offset = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7;
  const cells: (number | null)[] = [...Array<null>(offset).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  while (cells.length % 7 !== 0) cells.push(null);

  return (
    <Reveal className="mx-auto mt-10 max-w-2xl" delay={150}>
      <div
        role="group"
        aria-label={`${t.calendarTitle.replace('{month}', String(month)).replace('{year}', String(year))}. ${t.calendarMarked}: ${[...marked].join(', ')}`}
        className="rounded-3xl bg-ivory px-2.5 pb-6 pt-7 text-ink shadow-[0_24px_50px_-24px_rgb(0_0_0/.55)] sm:px-8 sm:pb-8 sm:pt-9"
      >
        <p className="text-center font-serif text-3xl tracking-wide text-wine sm:text-4xl">
          {t.calendarTitle.replace('{month}', String(month)).replace('{year}', String(year))}
        </p>
        <div className="mx-auto mt-3 h-px w-16 bg-champagne/70" />
        <div className="mt-4 grid grid-cols-7 gap-y-1 text-center">
          {t.weekdays.map((w) => (
            <span key={w} className="pb-2 text-[0.68rem] font-medium sm:text-sm uppercase tracking-wider text-champagne-dark">{w}</span>
          ))}
          {cells.map((day, i) =>
            day === null ? (
              <span key={`e${i}`} />
            ) : marked.has(day) ? (
              <span key={day} className="cal-mark relative flex aspect-square items-center justify-center" style={{ '--i': [...marked].indexOf(day) } as React.CSSProperties} data-testid="cal-marked">
                <HeartMark variant="solid" className="cal-heart absolute inset-[6%] h-[88%] w-[88%] text-wine" />
                <span className="relative font-serif text-lg font-semibold leading-none text-ivory sm:text-2xl">{day}</span>
              </span>
            ) : (
              <span key={day} className="flex aspect-square items-center justify-center font-serif text-lg text-ink-soft sm:text-2xl">{day}</span>
            ),
          )}
        </div>
      </div>
    </Reveal>
  );
}
