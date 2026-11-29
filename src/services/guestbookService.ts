import { wedding } from '../config/wedding';
import { validateWish, type WishInput } from '../lib/validation';
import type { GuestbookEntry } from '../types';
import { backend } from './backend';
import { ServiceError } from './types';

export function loadWishes(): Promise<GuestbookEntry[]> {
  return backend.listWishes();
}

/** Kiểm tra dữ liệu ở phía trình duyệt (UX), rồi gửi qua adapter. Production kiểm tra lại ở server. */
export async function sendWish(input: WishInput, token?: string) {
  const checked = validateWish(input, wedding.guestbook);
  if (!checked.ok) throw new ServiceError(checked.error);
  return backend.submitWish({ ...checked.value, token });
}
