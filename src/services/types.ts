import type { Guest, GuestbookEntry, RSVP } from '../types';
import type { RsvpInput } from '../lib/validation';

export interface InvitationData {
  guest: Guest;
  rsvp: RSVP | null;
}

/** Lỗi có thông điệp tiếng Việt an toàn để hiển thị trực tiếp cho khách. */
export class ServiceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ServiceError';
  }
}

/** Hợp đồng giữa giao diện và máy chủ (Supabase). */
export interface BackendAdapter {
  readonly mode: 'supabase' | 'unconfigured';
  /** Tra token → khách + RSVP hiện có. Trả về null nếu token không tồn tại. */
  getInvitation(token: string): Promise<InvitationData | null>;
  submitRsvp(token: string, input: RsvpInput): Promise<RSVP>;
  /** Chỉ trả về lời chúc đã được duyệt. */
  listWishes(): Promise<GuestbookEntry[]>;
  /** `token` (nếu có) giúp giới hạn tốc độ theo khách. */
  submitWish(input: { name: string; message: string; token?: string }): Promise<{ entry: GuestbookEntry | null; pendingApproval: boolean }>;
}
