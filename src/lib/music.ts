import { wedding } from '../config/wedding';

/**
 * Bộ phát nhạc nền dùng chung. Trình duyệt chỉ cho phát nhạc SAU một thao tác của người dùng, nên
 * "tự bật khi mở thiệp" thực ra là: bật ngay ở lần chạm/bấm đầu tiên của khách (thường là nút "Mở thiệp").
 * Nếu khách đã tự bấm tắt nhạc thì không tự bật lại.
 */
let playing = false;
let userChose = false; // khách đã tự bật/tắt bằng nút nhạc → tôn trọng lựa chọn đó
let armed = false;
let audio: HTMLAudioElement | null = null;
const listeners = new Set<() => void>();

function emit(): void {
  listeners.forEach((l) => l());
}

export const subscribeMusic = (l: () => void): (() => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
export const isMusicPlaying = (): boolean => playing;

async function start(): Promise<void> {
  if (playing) return;
  try {
    if (!wedding.music.src) return;
    audio ??= Object.assign(new Audio(wedding.music.src), { loop: true, volume: 0.6 });
    await audio.play();
    playing = true;
  } catch {
    playing = false; // file nhạc thiếu hoặc bị trình duyệt chặn
  }
  emit();
}

function stop(): void {
  audio?.pause();
  playing = false;
  emit();
}

/** Khách bấm nút nhạc. */
export async function toggleMusic(): Promise<void> {
  userChose = true;
  if (playing) stop();
  else await start();
}

/** Gọi một lần khi trang hiện ra: bật nhạc ở thao tác đầu tiên của khách (trừ khi chạm đúng nút nhạc). */
export function armMusicAutoplay(): void {
  if (armed || !wedding.music.autoplay || !wedding.music.src) return;
  armed = true;
  const events = ['pointerup', 'keydown'] as const;
  const onGesture = (e: Event) => {
    if (e.target instanceof Element && e.target.closest('[data-music-toggle]')) return;
    off();
    if (!userChose) void start();
  };
  const off = () => events.forEach((n) => window.removeEventListener(n, onGesture, true));
  events.forEach((n) => window.addEventListener(n, onGesture, true));
}
