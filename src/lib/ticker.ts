/** Thông số băng chuyền lời chúc (logic thuần để dễ kiểm thử). */

/** Số giây để băng chuyền trôi hết một vòng: mỗi lời chúc ~6,5 giây, tối thiểu 24 giây để đọc kịp. */
export function tickerSeconds(count: number): number {
  return Math.max(24, Math.round(count * 6.5));
}

/** Băng chuyền chỉ chạy khi đủ nhiều lời chúc; ít hơn thì hiện danh sách tĩnh. */
export function shouldAnimateTicker(count: number, minCount: number): boolean {
  return count >= Math.max(2, minCount);
}

/** Lấy các lời chúc mới nhất (danh sách đã sắp mới nhất trước) cho băng chuyền. */
export function tickerItems<T>(items: T[], max: number): T[] {
  return items.slice(0, Math.max(1, max));
}
