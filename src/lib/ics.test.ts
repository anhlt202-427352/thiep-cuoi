import { describe, expect, it } from 'vitest';
import { wedding } from '../config/wedding';
import { buildIcs, googleCalendarUrl } from './ics';

describe('ics', () => {
  const confirmed = wedding.events.filter((e) => e.status === 'confirmed');
  it('tạo file .ics đúng giờ UTC, xuống dòng CRLF', () => {
    const ics = buildIcs(confirmed, wedding, 'Đám cưới');
    expect(ics).toContain('DTSTART:20261219T010000Z'); // đón khách nhà gái 08:00 +07 ngày 19/12
    expect(ics).toContain('DTSTART:20261219T023000Z'); // tiệc nhà gái 09:30 +07
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('DTSTART:20261220T030000Z'); // 10:00 +07
    expect(ics).toContain('DTSTART:20261220T033000Z'); // 10:30 +07
    expect(ics).toContain('\r\n');
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(confirmed.length);
    expect(ics).toContain('GEO:20.808722;105.758222'); // toạ độ nhà gái
    expect(ics).toContain('LOCATION:Nhà gái\\, Xóm Ngõ Giữa');
  });
  it('mọi dòng không dài quá 75 byte', () => {
    const enc = new TextEncoder();
    for (const line of buildIcs(confirmed, wedding, 'Đám cưới Tuấn Anh & Quỳnh Trang').split('\r\n')) {
      expect(enc.encode(line).length).toBeLessThanOrEqual(75);
    }
  });
  it('link Google Calendar có ngày và địa điểm', () => {
    const ceremony = confirmed.find((e) => e.id === 'ceremony')!;
    const url = googleCalendarUrl(ceremony, wedding, 'Đám cưới');
    expect(url).toContain('dates=20261220T033000Z%2F20261220T053000Z');
    expect(url).toContain('S%C3%A2n+chung+c%C6%B0+HHB');
  });
});
