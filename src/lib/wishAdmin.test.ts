import { describe, expect, it } from 'vitest';
import { countWishes, filterWishes, type AdminWish } from './wishAdmin';

const w = (id: string, status: AdminWish['status'], createdAt: string): AdminWish => ({ id, name: id, message: 'Chúc mừng', status, createdAt });
const list = [w('a', 'approved', '2026-12-01T10:00:00Z'), w('b', 'pending', '2026-12-03T10:00:00Z'), w('c', 'pending', '2026-12-02T10:00:00Z'), w('d', 'rejected', '2026-12-04T10:00:00Z')];

describe('wishAdmin', () => {
  it('đếm theo trạng thái', () => {
    expect(countWishes(list)).toEqual({ pending: 2, approved: 1, rejected: 1, all: 4 });
  });
  it('chờ duyệt: cũ nhất lên đầu; nhóm khác: mới nhất lên đầu', () => {
    expect(filterWishes(list, 'pending').map((x) => x.id)).toEqual(['c', 'b']);
    expect(filterWishes(list, 'all').map((x) => x.id)).toEqual(['d', 'b', 'c', 'a']);
    expect(filterWishes(list, 'approved').map((x) => x.id)).toEqual(['a']);
  });
  it('không làm thay đổi mảng gốc', () => {
    const copy = [...list];
    filterWishes(list, 'all');
    expect(list).toEqual(copy);
  });
});
