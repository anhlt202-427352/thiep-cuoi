import type { WeddingConfig, WeddingEvent } from '../types';
import { toInstant } from './date';
import { venueOf } from './venues';

function fmtUtc(d: Date): string {
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

function escapeIcs(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/;/g, String.raw`\;`).replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

/** Gấp dòng theo chuẩn RFC 5545 (tối đa 75 byte/dòng, tính theo UTF-8). */
function fold(line: string): string {
  const enc = new TextEncoder();
  if (enc.encode(line).length <= 75) return line;
  const out: string[] = [];
  let cur = '';
  for (const ch of line) {
    if (enc.encode(cur + ch).length > (out.length === 0 ? 75 : 74)) {
      out.push(cur);
      cur = ch;
    } else cur += ch;
  }
  out.push(cur);
  return out.join('\r\n ');
}

export function eventRange(event: WeddingEvent, config: WeddingConfig): { start: Date; end: Date } {
  const start = toInstant(event.date, event.time, config.wedding.utcOffset);
  const end = event.endTime
    ? toInstant(event.date, event.endTime, config.wedding.utcOffset)
    : new Date(start.getTime() + config.wedding.calendarDurationMinutes * 60_000);
  return { start, end };
}

export function buildIcs(events: WeddingEvent[], config: WeddingConfig, calendarTitle: string): string {
  const stamp = fmtUtc(new Date());
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Wedding Invitation//VI', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  for (const e of events) {
    const { start, end } = eventRange(e, config);
    const v = venueOf(e, config);
    const venue = v ? [v.name, v.address].join(', ') : '';
    lines.push(
      'BEGIN:VEVENT',
      `UID:${e.id}-${config.wedding.date}@wedding-invitation`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${fmtUtc(start)}`,
      `DTEND:${fmtUtc(end)}`,
      `SUMMARY:${escapeIcs(`${e.title} – ${calendarTitle}`)}`,
      `LOCATION:${escapeIcs(venue)}`,
      ...(v?.coordinates ? [`GEO:${v.coordinates.lat};${v.coordinates.lng}`] : []),
      ...(e.description ? [`DESCRIPTION:${escapeIcs(e.description)}`] : []),
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}

export function googleCalendarUrl(event: WeddingEvent, config: WeddingConfig, calendarTitle: string): string {
  const { start, end } = eventRange(event, config);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: calendarTitle,
    dates: `${fmtUtc(start)}/${fmtUtc(end)}`,
    details: event.description ?? '',
    location: (() => {
      const v = venueOf(event, config);
      return v ? [v.name, v.address].join(', ') : '';
    })(),
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function downloadTextFile(filename: string, content: string, mime: string): void {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
