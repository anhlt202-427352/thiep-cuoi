import { useSyncExternalStore } from 'react';

/** Theo dõi một media query (để chọn bố cục thẻ trên điện thoại / bảng trên máy tính). */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (notify) => {
      const mq = window.matchMedia(query);
      mq.addEventListener('change', notify);
      return () => mq.removeEventListener('change', notify);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

