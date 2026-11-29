import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  className?: string;
  /** Thu nhỏ tối đa (0.5 = tới một nửa cỡ chữ gốc). Quá mức này mới cho phép xuống dòng. */
  minScale?: number;
}

/**
 * Giữ cụm chữ quan trọng (tên khách, tên cô dâu chú rể…) trên MỘT dòng ở mọi cỡ màn hình:
 * chữ giữ cỡ gốc nếu đủ chỗ, nếu hẹp quá thì tự thu nhỏ vừa khít. Đo lại khi xoay máy,
 * đổi cỡ cửa sổ hoặc khi font tải xong. Nếu phải thu quá `minScale` thì chịu xuống dòng để chữ vẫn đọc được.
 */
export function FitLine({ children, className = '', minScale = 0.5 }: Props) {
  const outerRef = useRef<HTMLSpanElement | null>(null);
  const innerRef = useRef<HTMLSpanElement | null>(null);
  const [fit, setFit] = useState({ scale: 1, wrap: false });

  useLayoutEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;

    const measure = () => {
      const previousSize = inner.style.fontSize;
      const previousSpace = inner.style.whiteSpace;
      inner.style.fontSize = '1em';
      inner.style.whiteSpace = 'nowrap';
      const needed = inner.scrollWidth;
      const available = outer.clientWidth;
      inner.style.fontSize = previousSize;
      inner.style.whiteSpace = previousSpace;
      if (needed <= 0 || available <= 0) return;
      const raw = available / needed;
      const next = raw >= 1 ? { scale: 1, wrap: false } : raw >= minScale ? { scale: Math.floor(raw * 1000) / 1000, wrap: false } : { scale: minScale, wrap: true };
      setFit((cur) => (cur.scale === next.scale && cur.wrap === next.wrap ? cur : next));
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(outer);
    void document.fonts?.ready.then(measure);
    return () => observer.disconnect();
  }, [children, minScale]);

  return (
    <span ref={outerRef} className={`block w-full ${className}`}>
      <span ref={innerRef} className={fit.wrap ? 'inline-block text-balance break-words' : 'inline-block whitespace-nowrap'} style={{ fontSize: `${fit.scale}em` }}>
        {children}
      </span>
    </span>
  );
}
