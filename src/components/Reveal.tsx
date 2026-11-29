import type { CSSProperties, ReactNode } from 'react';
import { useReveal } from '../hooks/useReveal';

interface Props {
  children: ReactNode;
  delay?: number;
  className?: string;
}

/** Bọc nội dung để hiện dần khi cuộn tới (tự tắt nếu người dùng bật "giảm chuyển động"). */
export function Reveal({ children, delay = 0, className = '' }: Props) {
  const [ref, visible] = useReveal<HTMLDivElement>();
  return (
    <div
      ref={ref}
      className={`reveal ${visible ? 'is-visible' : ''} ${className}`}
      style={{ '--reveal-delay': `${delay}ms` } as CSSProperties}
    >
      {children}
    </div>
  );
}
