import { createSupabaseAdapter } from './supabaseAdapter';
import { ServiceError, type BackendAdapter } from './types';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** Dùng khi quên khai báo Supabase: trang thiệp vẫn mở được, nhưng RSVP/lưu bút báo lỗi rõ ràng thay vì lưu giả. */
const notConfigured: BackendAdapter = {
  mode: 'unconfigured',
  async getInvitation() {
    throw new ServiceError('Chưa cấu hình Supabase (thiếu VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY).');
  },
  async submitRsvp() {
    throw new ServiceError('Chưa cấu hình máy chủ nhận phản hồi.');
  },
  async listWishes() {
    throw new ServiceError('Chưa cấu hình máy chủ lưu bút.');
  },
  async submitWish() {
    throw new ServiceError('Chưa cấu hình máy chủ lưu bút.');
  },
};

/** Backend duy nhất là Supabase (cần cả hai biến môi trường, xem .env.example và README). */
export const backend: BackendAdapter = url && anonKey ? createSupabaseAdapter(url, anonKey) : notConfigured;
