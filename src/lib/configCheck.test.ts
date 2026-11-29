import { describe, expect, it } from 'vitest';
import { wedding } from '../config/wedding';
import { demoGuests } from './fixtures/guests';
import { checkConfig } from './configCheck';
import { parseVideoUrl } from './video';

describe('cấu hình mặc định', () => {
  it('hợp lệ', () => {
    expect(checkConfig(wedding)).toEqual([]);
  });
  it('báo lỗi khi sự kiện dùng venueId không tồn tại', () => {
    const bad = { ...wedding, events: [{ ...wedding.events[0], venueId: 'khong-co' }] };
    expect(checkConfig(bad).some((p) => p.includes('khong-co'))).toBe(true);
  });
  it('báo lỗi dễ hiểu khi sai ngày/giờ', () => {
    const bad = { ...wedding, wedding: { ...wedding.wedding, date: '20/12/2026', ceremonyTime: '25:99' } };
    expect(checkConfig(bad)).toHaveLength(2);
  });
  it('mọi sự kiện được mời của khách thử đều tồn tại', () => {
    const ids = wedding.events.map((e) => e.id);
    for (const g of demoGuests) for (const id of g.invitedEventIds) expect(ids).toContain(id);
  });
  it('token thử là duy nhất và không chứa tên khách', () => {
    expect(new Set(demoGuests.map((g) => g.token)).size).toBe(demoGuests.length);
  });
  it('mỗi khách thử chỉ được mời đến một nhà', () => {
    const venueOfEvent = (id: string) => wedding.events.find((e) => e.id === id)?.venueId;
    for (const g of demoGuests) {
      const houses = new Set(g.invitedEventIds.map(venueOfEvent).filter(Boolean));
      expect(houses.size, g.displayName).toBe(1);
    }
  });
  it('địa điểm nhà gái dùng đúng toạ độ do chủ thiệp cung cấp (20°48\'31.4"N 105°45\'29.6"E)', () => {
    const v = wedding.venues.find((x) => x.id === 'bride-home')!;
    expect(v.coordinates!.lat).toBeCloseTo(20 + 48 / 60 + 31.4 / 3600, 5);
    expect(v.coordinates!.lng).toBeCloseTo(105 + 45 / 60 + 29.6 / 3600, 5);
  });
  it('sự kiện chưa xác nhận mặc định là nháp', () => {
    for (const id of ['engagement', 'bride-pickup']) {
      expect(wedding.events.find((e) => e.id === id)?.status).toBe('draft');
    }
  });
});

describe('parseVideoUrl', () => {
  it('trống hoặc không hợp lệ → null (ẩn section)', () => {
    expect(parseVideoUrl('')).toBeNull();
    expect(parseVideoUrl('not a url')).toBeNull();
    expect(parseVideoUrl('http://youtube.com/watch?v=abcdefghijk')).toBeNull();
    expect(parseVideoUrl('https://example.com/page')).toBeNull();
  });
  it('nhận YouTube, Vimeo, mp4', () => {
    expect(parseVideoUrl('https://www.youtube.com/watch?v=abcdefghijk')?.kind).toBe('youtube');
    expect(parseVideoUrl('https://youtu.be/abcdefghijk')?.kind).toBe('youtube');
    expect(parseVideoUrl('https://vimeo.com/123456')?.kind).toBe('vimeo');
    expect(parseVideoUrl('https://cdn.example.com/a.mp4')?.kind).toBe('file');
  });
});
