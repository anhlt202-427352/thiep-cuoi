/** Logic thuần (không gọi mạng) của tab duyệt lời chúc trong trang quản lý. */

export type WishStatus = 'pending' | 'approved' | 'rejected';

export interface AdminWish {
  id: string;
  name: string;
  message: string;
  status: WishStatus;
  createdAt: string;
  /** Tên khách mời nếu lời chúc được gửi từ link cá nhân của khách */
  guestName?: string;
}

export const WISH_STATUS_LABEL: Record<WishStatus, string> = { pending: 'Chờ duyệt', approved: 'Đã duyệt', rejected: 'Đã từ chối' };

export type WishFilter = WishStatus | 'all';

export interface WishCounts {
  pending: number;
  approved: number;
  rejected: number;
  all: number;
}

export function countWishes(wishes: AdminWish[]): WishCounts {
  const counts: WishCounts = { pending: 0, approved: 0, rejected: 0, all: wishes.length };
  for (const w of wishes) counts[w.status]++;
  return counts;
}

/** Lọc theo trạng thái; lời chúc chờ duyệt cũ nhất lên đầu (để duyệt theo thứ tự gửi), các nhóm khác mới nhất lên đầu. */
export function filterWishes(wishes: AdminWish[], filter: WishFilter): AdminWish[] {
  const list = filter === 'all' ? [...wishes] : wishes.filter((w) => w.status === filter);
  const asc = filter === 'pending';
  return list.sort((a, b) => (asc ? a.createdAt.localeCompare(b.createdAt) : b.createdAt.localeCompare(a.createdAt)));
}

export function formatWishTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}
