/**
 * Cánh hồng rơi nhẹ nhàng phía trên thiệp (chỉ dùng CSS transform → nhẹ, không cần thư viện).
 * - Không bắt chạm (pointer-events: none) nên không cản việc bấm nút/cuộn.
 * - Tự ẩn khi người dùng bật "giảm chuyển động"; trên điện thoại chỉ hiện một nửa số cánh.
 * - Tắt hẳn bằng featureFlags.fallingPetals = false trong wedding.ts.
 */
import type { CSSProperties } from 'react';

// Bộ sinh số giả ngẫu nhiên cố định → vị trí cánh hoa ổn định giữa các lần tải (chỉ để trang trí)
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Sắc hồng: đỏ thẫm, đỏ hồng, hồng phấn, hồng nhạt
const COLORS = ['#a3122e', '#c2203f', '#d9405b', '#e8697f', '#f09aab', '#f6bcc7'];

const rand = mulberry32(1220);
const PETALS = Array.from({ length: 18 }, (_, i) => ({
  id: i,
  left: 2 + rand() * 94,
  size: 15 + rand() * 15,
  fall: 13 + rand() * 13,
  delay: -rand() * 26,
  sway: 30 + rand() * 80,
  swaySecs: 3.5 + rand() * 3.5,
  spin: 4 + rand() * 5,
  color: COLORS[i % COLORS.length],
}));

export function RosePetals() {
  return (
    <div className="petals" aria-hidden="true">
      {PETALS.map((p) => (
        <span
          key={p.id}
          className={`petal ${p.id >= 9 ? 'max-md:hidden' : ''}`}
          style={
            {
              '--x': `${p.left}%`,
              '--s': `${p.size}px`,
              '--fall': `${p.fall}s`,
              '--delay': `${p.delay}s`,
              '--sway': `${p.sway}px`,
              '--swaysecs': `${p.swaySecs}s`,
              '--spin': `${p.spin}s`,
            } as CSSProperties
          }
        >
          <span className="petal-sway">
            <svg viewBox="0 0 40 50" className="petal-spin block h-full w-full">
              <path d="M20 2C31 9 41 23 33 38C29 46 12 47 7 38C-1 23 9 9 20 2Z" style={{ fill: p.color }} />
              <path d="M20 8C15 18 14 30 20 42" stroke="#fff" strokeOpacity=".35" strokeWidth="1.6" fill="none" strokeLinecap="round" />
              <path d="M20 2C31 9 41 23 33 38" stroke="#fff" strokeOpacity=".25" strokeWidth="1.4" fill="none" strokeLinecap="round" />
            </svg>
          </span>
        </span>
      ))}
    </div>
  );
}
