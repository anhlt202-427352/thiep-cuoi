import { Pause, Play } from 'lucide-react';
import { useState } from 'react';
import { wedding } from '../config/wedding';
import { tickerSeconds } from '../lib/ticker';
import type { GuestbookEntry } from '../types';

function WishCard({ wish, dup = false }: { wish: GuestbookEntry; dup?: boolean }) {
  return (
    <li className={`card flex gap-3.5 p-4${dup ? ' wish-ticker-dup' : ''}`} aria-hidden={dup || undefined}>
      <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blush font-serif text-xl text-wine">{wish.name.trim().charAt(0).toUpperCase()}</span>
      <div className="min-w-0">
        {/* React tự escape nội dung → không thể chèn mã độc (XSS) */}
        <p className="font-medium">{wish.name}</p>
        <p className="mt-1 line-clamp-4 whitespace-pre-line break-words text-[0.93rem] text-ink-soft">{wish.message}</p>
      </div>
    </li>
  );
}

/**
 * Băng chuyền dọc: các lời chúc tự trượt từ dưới lên trong một khung cố định chiều cao (trang không dài thêm dù có nhiều lời chúc).
 * - Danh sách được nhân đôi để vòng lặp liền mạch; bản sao ẩn với trình đọc màn hình.
 * - Rê chuột / chạm vào thì dừng; có nút Tạm dừng / Tiếp tục.
 * - Người bật "giảm chuyển động" (prefers-reduced-motion) thấy khung cuộn tay bình thường, không tự trượt (xử lý trong CSS).
 */
export function WishTicker({ wishes }: { wishes: GuestbookEntry[] }) {
  const t = wedding.texts.guestbook;
  const [paused, setPaused] = useState(false);
  return (
    <div>
      <div className="wish-ticker" data-paused={paused} data-testid="wish-ticker" tabIndex={0} aria-label={t.title}>
        <ul className="wish-ticker-track" style={{ ['--ticker-secs' as string]: `${tickerSeconds(wishes.length)}s` }}>
          {wishes.map((w) => <WishCard key={w.id} wish={w} />)}
          {wishes.map((w) => <WishCard key={`dup-${w.id}`} wish={w} dup />)}
        </ul>
      </div>
      <button type="button" onClick={() => setPaused((p) => !p)} className="wish-ticker-toggle mx-auto mt-3 flex items-center gap-2 text-sm text-ink-soft hover:text-wine" aria-pressed={paused}>
        {paused ? <Play className="h-4 w-4" aria-hidden="true" /> : <Pause className="h-4 w-4" aria-hidden="true" />}
        {paused ? t.tickerResume : t.tickerPause}
      </button>
    </div>
  );
}
