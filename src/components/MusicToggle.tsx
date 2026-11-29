import { Volume2, VolumeX } from 'lucide-react';
import { useEffect, useSyncExternalStore } from 'react';
import { wedding } from '../config/wedding';
import { armMusicAutoplay, isMusicPlaying, subscribeMusic, toggleMusic } from '../lib/music';

/** Nút bật/tắt nhạc. Nhạc tự bật ở lần chạm đầu tiên của khách (thường là nút "Mở thiệp"), khách có thể tắt bất cứ lúc nào. */
export function MusicToggle({ className = '' }: { className?: string }) {
  const playing = useSyncExternalStore(subscribeMusic, isMusicPlaying);
  const t = wedding.texts.music;

  useEffect(() => {
    armMusicAutoplay();
  }, []);

  if (!wedding.music.src) return null;

  return (
    <button
      type="button"
      data-music-toggle
      onClick={() => void toggleMusic()}
      aria-pressed={playing}
      aria-label={playing ? t.off : t.on}
      title={playing ? t.off : t.on}
      className={`flex h-11 w-11 items-center justify-center rounded-full border border-champagne/60 text-ink transition hover:bg-champagne-light/60 ${className}`}
    >
      {playing ? <Volume2 className="h-5 w-5" aria-hidden="true" /> : <VolumeX className="h-5 w-5" aria-hidden="true" />}
    </button>
  );
}
