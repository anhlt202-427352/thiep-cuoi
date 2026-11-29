import { wedding } from '../config/wedding';
import type { HeartStyle } from '../types';

const HEART = 'M16 28C16 28 3 19.5 3 11.2C3 7.2 6 4.5 9.4 4.5C12.2 4.5 14.6 6 16 8.4C17.4 6 19.8 4.5 22.6 4.5C26 4.5 29 7.2 29 11.2C29 19.5 16 28 16 28Z';

interface Props {
  className?: string;
  /** Mặc định lấy từ couple.heartStyle trong wedding.ts */
  variant?: HeartStyle;
}

/** Hình trái tim thay cho dấu "&". Màu lấy theo màu chữ hiện tại (currentColor). */
export function HeartMark({ className = '', variant = wedding.couple.heartStyle }: Props) {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 32 32" className={className} fill="none" strokeLinejoin="round" strokeLinecap="round">
      {variant === 'solid' && <path d={HEART} fill="currentColor" />}
      {variant === 'outline' && <path d={HEART} stroke="currentColor" strokeWidth="2.2" />}
      {variant === 'double' && (
        <>
          <path d={HEART} stroke="currentColor" strokeWidth="1.8" opacity=".6" transform="translate(-3.2 -2.4) scale(.92)" />
          <path d={HEART} fill="currentColor" transform="translate(3.4 3) scale(.8)" />
        </>
      )}
      {variant === 'ornate' && (
        <>
          <path d={HEART} fill="currentColor" />
          <path d={HEART} style={{ stroke: "var(--color-ivory)" }} strokeWidth="1.1" opacity=".75" transform="translate(16 16) scale(.72) translate(-16 -15.6)" />
          <circle cx="16" cy="2.2" r="1.3" fill="currentColor" />
          <circle cx="6.5" cy="29.2" r=".9" fill="currentColor" opacity=".7" />
          <circle cx="25.5" cy="29.2" r=".9" fill="currentColor" opacity=".7" />
        </>
      )}
    </svg>
  );
}
