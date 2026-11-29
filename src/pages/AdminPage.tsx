import { ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useDocumentMeta } from '../hooks/useDocumentMeta';

/**
 * TRANG NÀY CHỈ LÀ THÔNG BÁO TRUNG THỰC — KHÔNG PHẢI DASHBOARD.
 * Dashboard quản trị có đăng nhập (Supabase Auth) chưa được xây dựng trong bản MVP này.
 * Việc này cố ý: một trang "admin" không có xác thực thật sẽ làm lộ danh sách khách.
 */
export function AdminPage() {
  useDocumentMeta('Quản trị', true);
  return (
    <main className="mx-auto flex min-h-svh max-w-2xl flex-col justify-center px-6 py-16">
      <ShieldAlert className="h-10 w-10 text-wine" aria-hidden="true" />
      <h1 className="mt-4 text-4xl">Trang quản trị chưa được xây dựng</h1>
      <p className="mt-4 text-ink-soft">
        Bản MVP này <strong>chưa có dashboard quản trị</strong> và cố ý không có trang quản trị công khai, vì một trang không có đăng nhập thật sẽ làm lộ danh sách khách mời.
      </p>
      <p className="mt-4 text-ink-soft">Trong lúc chờ, bạn quản lý khách mời bằng quy trình sau (xem README):</p>
      <ol className="mt-3 list-decimal space-y-1.5 pl-6 text-ink-soft">
        <li>Soạn danh sách khách trong Google Sheets → xuất CSV (UTF-8).</li>
        <li>Chạy <code className="rounded bg-cream px-1.5">npm run guests:import</code> để sinh token ngẫu nhiên và file CSV có link mời.</li>
        <li>Nhập danh sách khách vào Supabase bằng file SQL được sinh ra; xem RSVP và lời chúc trong Supabase Studio (có đăng nhập).</li>
      </ol>
      <Link to="/" className="btn btn-ghost mt-8 self-start">Về trang thiệp</Link>
    </main>
  );
}
