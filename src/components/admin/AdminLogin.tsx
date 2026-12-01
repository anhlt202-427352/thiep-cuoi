import { LockKeyhole } from 'lucide-react';
import { useState, type FormEvent } from 'react';

export function AdminLogin({ onSubmit, error }: { onSubmit: (email: string, password: string) => Promise<void>; error?: string }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      await onSubmit(email, password);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-svh max-w-sm flex-col justify-center px-6 py-12">
      <LockKeyhole className="h-9 w-9 text-wine" aria-hidden="true" />
      <h1 className="mt-4 text-4xl">Guest Manager</h1>
      <p className="mt-2 text-sm text-ink-soft">Đăng nhập bằng tài khoản quản trị để quản lý khách mời.</p>
      <form onSubmit={submit} className="mt-6 space-y-4">
        <div>
          <label htmlFor="admin-email" className="mb-1 block text-sm text-ink-soft">Email</label>
          <input id="admin-email" type="email" autoComplete="username" inputMode="email" required className="field" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <label htmlFor="admin-password" className="mb-1 block text-sm text-ink-soft">Mật khẩu</label>
          <input id="admin-password" type="password" autoComplete="current-password" required className="field" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        {error && <p role="alert" className="rounded-xl bg-wine/10 px-4 py-3 text-sm text-wine">{error}</p>}
        <button type="submit" disabled={busy} className="btn btn-primary w-full">{busy ? 'Đang đăng nhập…' : 'Đăng nhập'}</button>
      </form>
    </main>
  );
}
