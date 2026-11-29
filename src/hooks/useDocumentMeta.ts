import { useEffect } from 'react';

/** Đặt title và (tuỳ chọn) noindex cho trang hiện tại; tự khôi phục khi rời trang. */
export function useDocumentMeta(title: string | null, noindex: boolean): void {
  useEffect(() => {
    const previousTitle = document.title;
    if (title) document.title = title;
    let meta: HTMLMetaElement | null = null;
    if (noindex) {
      meta = document.createElement('meta');
      meta.name = 'robots';
      meta.content = 'noindex, nofollow';
      document.head.appendChild(meta);
    }
    return () => {
      document.title = previousTitle;
      meta?.remove();
    };
  }, [title, noindex]);
}
