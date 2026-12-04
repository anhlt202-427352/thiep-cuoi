import { describe, expect, it } from 'vitest';
import { shouldAnimateTicker, tickerItems, tickerSeconds } from './ticker';

describe('băng chuyền lời chúc', () => {
  it('thời gian một vòng tỉ lệ theo số lời chúc, tối thiểu 24 giây', () => {
    expect(tickerSeconds(3)).toBe(24);
    expect(tickerSeconds(10)).toBe(65);
    expect(tickerSeconds(30)).toBe(195);
  });
  it('chỉ trôi khi đủ số lời chúc tối thiểu', () => {
    expect(shouldAnimateTicker(3, 4)).toBe(false);
    expect(shouldAnimateTicker(4, 4)).toBe(true);
    expect(shouldAnimateTicker(1, 1)).toBe(false);
  });
  it('lấy tối đa N lời chúc mới nhất', () => {
    expect(tickerItems([1, 2, 3, 4], 2)).toEqual([1, 2]);
    expect(tickerItems([1, 2], 30)).toEqual([1, 2]);
  });
});
