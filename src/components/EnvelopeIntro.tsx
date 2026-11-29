import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { wedding } from '../config/wedding';
import { BootCover } from './BootCover';
import { HeartMark } from './HeartMark';

/**
 * Phong bì ở ĐẦU trang, liền mạch với ảnh bìa:
 *   bấm trái tim "Mở thiệp" → nắp mở, hai ảnh cưới trồi lên → hai ảnh cùng bay xuống đúng vị trí ảnh bìa
 *   trong lúc trang tự trượt xuống phần thông tin chính (phong bì giữ nguyên, trôi lên phía trên).
 * Bay xong thì phong bì được gỡ hẳn khỏi trang (vuốt lên không còn thấy phong bì), chỉ còn màn hình chính.
 * Chỉ phát một lần mỗi phiên trình duyệt (tải lại trang vào thẳng ảnh bìa).
 * Tắt bằng featureFlags.envelope = false trong wedding.ts.
 */
const STORAGE_KEY = 'wedding:envelope-opened';
const OPEN_MS = 1900; // thời gian phần "mở nắp + ảnh trồi lên"
const BOOT_MIN_MS = 300; // màn hình chờ hiện tối thiểu (tránh nhấp nháy khi mọi thứ đã sẵn sàng ngay)
const BOOT_FADE_MS = 800; // thời gian màn hình chờ mờ đi
const FLY_MS = 1400; // thời gian ảnh bay về ảnh bìa + trang trượt xuống
type Phase = 'closed' | 'opening' | 'leaving' | 'done';

function alreadyOpened(): boolean {
  try {
    return window.sessionStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function markOpened(): void {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, '1');
  } catch {
    /* bỏ qua */
  }
}

interface Box {
  cx: number;
  cy: number;
  w: number;
  h: number;
  rot: number;
}

const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
const ease = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);

/** Vị trí/kích thước/góc nghiêng hiện tại của một phần tử (kích thước chưa xoay, tâm theo màn hình). */
function boxOf(el: HTMLElement): Box {
  const r = el.getBoundingClientRect();
  const m = new DOMMatrixReadOnly(getComputedStyle(el).transform);
  return { cx: r.left + r.width / 2, cy: r.top + r.height / 2, w: el.offsetWidth, h: el.offsetHeight, rot: Math.atan2(m.b, m.a) * (180 / Math.PI) };
}

/** Vị trí cuộn để phần ảnh bìa nằm ngay dưới thanh menu. */
function heroScrollTop(): number {
  const home = document.getElementById('home');
  return home ? Math.max(0, home.getBoundingClientRect().top + window.scrollY - 72) : 0;
}

export function EnvelopeIntro() {
  const t = wedding.texts.envelope;
  const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [phase, setPhase] = useState<Phase>(() => (alreadyOpened() ? 'done' : 'closed'));
  const keepTopRef = useRef<number | null>(null); // vị trí ảnh bìa trên màn hình ngay trước khi gỡ phong bì
  const photoRefs = useRef<(HTMLDivElement | null)[]>([]);
  const flyRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [startBoxes, setStartBoxes] = useState<Box[]>([]);
  const locked = phase !== 'done';
  // Chuẩn bị: chờ font + ảnh trong phong bì giải mã xong rồi mới cho cảnh phong bì xuất hiện (tránh giật/nhảy chữ, ảnh hiện từng mảng)
  const [ready, setReady] = useState(reduced); // giảm chuyển động: bỏ màn hình chờ
  const [coverGone, setCoverGone] = useState(reduced);

  // Danh sách ảnh: ảnh chính (+ ảnh phụ nếu có) và ảnh bìa thật mà chúng sẽ bay tới
  const photos = [{ media: wedding.heroImage, targetId: 'hero-photo-main', cls: 'env-photo env-photo-main' }];
  if (wedding.heroImageSecondary) photos.push({ media: wedding.heroImageSecondary, targetId: 'hero-photo-secondary', cls: 'env-photo env-photo-second' });

  // Khi chưa bay xong: khoá cuộn, về đầu trang, ẩn ảnh bìa thật & tạm dừng hiệu ứng vào trang của ảnh bìa
  useLayoutEffect(() => {
    if (!locked) return;
    const root = document.documentElement;
    if (phase === 'closed') {
      root.dataset.envelope = 'closed';
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [locked, phase]);

  useEffect(() => {
    if (phase !== 'closed' || ready) return;
    let cancelled = false;
    const decodes = photos.map((p) => {
      const img = new Image();
      img.src = p.media.src;
      return img.decode().catch(() => undefined);
    });
    const loaded = Promise.all([document.fonts?.ready, ...decodes]);
    const giveUp = new Promise((resolve) => window.setTimeout(resolve, 3000));
    const minimum = new Promise((resolve) => window.setTimeout(resolve, BOOT_MIN_MS));
    void Promise.all([Promise.race([loaded, giveUp]), minimum]).then(() => {
      if (cancelled) return;
      requestAnimationFrame(() => requestAnimationFrame(() => setReady(true)));
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  useEffect(() => {
    if (!ready || coverGone) return;
    const id = window.setTimeout(() => setCoverGone(true), BOOT_FADE_MS);
    return () => window.clearTimeout(id);
  }, [ready, coverGone]);

  function open() {
    if (phase !== 'closed') return;
    markOpened();
    if (reduced) {
      delete document.documentElement.dataset.envelope;
      setPhase('done');
      return;
    }
    setPhase('opening');
  }

  useEffect(() => {
    if (phase !== 'opening') return;
    const id = window.setTimeout(() => {
      setStartBoxes(photoRefs.current.filter((el): el is HTMLDivElement => el !== null).map(boxOf));
      setPhase('leaving');
    }, OPEN_MS);
    return () => window.clearTimeout(id);
  }, [phase]);

  // Bay: các ảnh bay về ảnh bìa trong lúc trang trượt xuống phần thông tin chính
  useLayoutEffect(() => {
    if (phase !== 'leaving') return;
    const root = document.documentElement;
    root.dataset.envelope = 'flying'; // chữ của ảnh bìa bắt đầu hiện, ảnh bìa thật vẫn ẩn cho tới khi ảnh bay tới nơi
    const y0 = window.scrollY;
    const y1 = heroScrollTop();
    let raf = 0;
    const startedAt = performance.now();
    const finish = () => {
      delete root.dataset.envelope;
      keepTopRef.current = document.getElementById('home')?.getBoundingClientRect().top ?? null;
      setPhase('done');
    };
    const frame = (now: number) => {
      const p = Math.min(1, (now - startedAt) / FLY_MS);
      const k = ease(p);
      window.scrollTo({ top: lerp(y0, y1, k), behavior: 'instant' });
      for (let i = 0; i < photos.length; i++) {
        const from = startBoxes[i];
        const target = document.getElementById(photos[i].targetId);
        const fly = flyRefs.current[i];
        if (!from || !target || !fly) {
          finish();
          return;
        }
        const to = boxOf(target);
        const w = lerp(from.w, to.w, k);
        const h = lerp(from.h, to.h, k);
        fly.style.width = `${w}px`;
        fly.style.height = `${h}px`;
        fly.style.transform = `translate(${lerp(from.cx, to.cx, k) - w / 2}px, ${lerp(from.cy, to.cy, k) - h / 2}px) rotate(${lerp(from.rot, to.rot, k)}deg)`;
        fly.style.borderWidth = `${lerp(5, 6, k)}px`;
        fly.style.borderRadius = `${lerp(5.6, 16, k)}px`;
      }
      if (p < 1) raf = requestAnimationFrame(frame);
      else finish();
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, startBoxes]);

  // Phong bì vừa được gỡ khỏi trang → trang ngắn đi, cuộn bù để ảnh bìa đứng yên đúng chỗ (không bị giật)
  useLayoutEffect(() => {
    if (phase !== 'done' || keepTopRef.current === null) return;
    const home = document.getElementById('home');
    if (home) window.scrollTo({ top: Math.max(0, home.getBoundingClientRect().top + window.scrollY - keepTopRef.current), behavior: 'instant' });
    keepTopRef.current = null;
  }, [phase]);

  if (phase === 'done') return null;

  return (
    <>
      {!coverGone && <BootCover hidden={ready} />}
      <section id="top" aria-label={t.title} className="env-intro" data-phase={phase} data-ready={ready ? 'true' : 'false'}>
        <div className="env-title-slot">
          <p className="env-title">{t.title}</p>
        </div>

        <div className="env-stage">
          <div className="env-back" />
          <div className="env-photo-layer">
            {photos.map((p, i) => (
              <div key={p.targetId} ref={(el) => { photoRefs.current[i] = el; }} className={p.cls}>
                <img src={p.media.src} alt="" width={p.media.width} height={p.media.height} decoding="async" />
              </div>
            ))}
          </div>
          <div className="env-front" />
          <div className="env-flap" />
          <button type="button" className="env-seal" onClick={open} disabled={phase !== 'closed'} aria-label={t.open}>
            <HeartMark className="env-heart" variant="solid" />
            <span className="env-label">{t.open}</span>
          </button>
        </div>
      </section>
      {phase === 'leaving' &&
        startBoxes.length > 0 &&
        createPortal(
          <>
            {photos.map((p, i) => (
              <div key={p.targetId} ref={(el) => { flyRefs.current[i] = el; }} className="env-fly" aria-hidden="true">
                <img src={p.media.src} alt="" decoding="async" />
              </div>
            ))}
          </>,
          document.body,
        )}
    </>
  );
}
