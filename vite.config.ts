import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { wedding } from './src/config/wedding.ts';

/**
 * Plugin nhỏ: điền title / mô tả / Open Graph vào index.html từ src/config/wedding.ts,
 * để bạn chỉ cần sửa một file cấu hình duy nhất.
 */
function weddingHtmlMeta() {
  const escapeHtml = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  return {
    name: 'wedding-html-meta',
    transformIndexHtml(html: string) {
      const siteUrl = (process.env.VITE_SITE_URL ?? wedding.site.url).replace(/\/$/, '');
      const ogImage = wedding.site.ogImage.startsWith('http')
        ? wedding.site.ogImage
        : `${siteUrl}${wedding.site.ogImage}`;
      return html
        .replaceAll('__SITE_TITLE__', escapeHtml(wedding.site.title))
        .replaceAll('__SITE_DESCRIPTION__', escapeHtml(wedding.site.description))
        .replaceAll('__SITE_URL__', escapeHtml(siteUrl))
        .replaceAll('__OG_IMAGE__', escapeHtml(ogImage));
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), weddingHtmlMeta()],
  server: { host: true },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
  },
});
