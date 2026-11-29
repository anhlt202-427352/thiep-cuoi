export type VideoSource =
  | { kind: 'youtube'; id: string; embed: string }
  | { kind: 'vimeo'; id: string; embed: string }
  | { kind: 'file'; src: string };

/** Nhận diện link video hợp lệ (https). Trả về null nếu để trống hoặc không hợp lệ → phần Video tự ẩn. */
export function parseVideoUrl(raw: string): VideoSource | null {
  const value = raw.trim();
  if (!value) return null;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:') return null;
  const host = url.hostname.replace(/^www\./, '');
  if (host === 'youtu.be') {
    const id = url.pathname.slice(1);
    return /^[\w-]{6,20}$/.test(id) ? { kind: 'youtube', id, embed: `https://www.youtube-nocookie.com/embed/${id}` } : null;
  }
  if (host === 'youtube.com' || host === 'm.youtube.com') {
    const id = url.searchParams.get('v') ?? url.pathname.match(/\/(?:embed|shorts)\/([\w-]{6,20})/)?.[1] ?? '';
    return /^[\w-]{6,20}$/.test(id) ? { kind: 'youtube', id, embed: `https://www.youtube-nocookie.com/embed/${id}` } : null;
  }
  if (host === 'vimeo.com') {
    const id = url.pathname.match(/\/(\d+)/)?.[1];
    return id ? { kind: 'vimeo', id, embed: `https://player.vimeo.com/video/${id}` } : null;
  }
  if (/\.(mp4|webm)$/i.test(url.pathname)) return { kind: 'file', src: value };
  return null;
}
