/** Hoạ tiết trang trí nhỏ dạng SVG (không cần tải ảnh). */
export function Divider({ className = '' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 160 16" className={`mx-auto h-4 w-40 text-champagne ${className}`} fill="none" stroke="currentColor" strokeWidth="1">
      <path d="M0 8h62M98 8h62" />
      <path d="M80 1.5l5.5 6.5L80 14.5 74.5 8z" fill="currentColor" stroke="none" />
      <circle cx="68" cy="8" r="1.6" fill="currentColor" stroke="none" />
      <circle cx="92" cy="8" r="1.6" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function Rings({ className = '' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 64 40" className={className} fill="none" strokeWidth="2.2">
      <circle cx="24" cy="22" r="14" stroke="currentColor" />
      <circle cx="40" cy="22" r="14" stroke="currentColor" opacity=".7" />
      <path d="M32 2l3 4-3 4-3-4z" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function Sprig({ className = '', flip = false }: { className?: string; flip?: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 120 200" className={className} style={flip ? { transform: 'scaleX(-1)' } : undefined} fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round">
      <path d="M60 196C58 150 62 100 60 10" />
      {[30, 60, 90, 120, 150].map((y, i) => (
        <g key={y}>
          <path d={`M${60 + (i % 2 ? 1 : -1) * 2} ${y + 14}C${i % 2 ? 90 : 30} ${y + 8} ${i % 2 ? 98 : 22} ${y - 8} ${i % 2 ? 96 : 24} ${y - 18}C${i % 2 ? 76 : 44} ${y - 14} ${i % 2 ? 64 : 56} ${y} ${60 + (i % 2 ? 1 : -1) * 2} ${y + 14}z`} fill="currentColor" fillOpacity=".12" />
        </g>
      ))}
      <circle cx="60" cy="8" r="4" fill="currentColor" fillOpacity=".25" />
    </svg>
  );
}
