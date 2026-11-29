/**
 * Màu sắc & font của trang. Sửa mã màu (dạng #rrggbb) để đổi phong cách.
 * Các giá trị này được áp vào CSS khi trang khởi động (xem applyTheme).
 * Lưu ý: nếu đổi màu nền hoặc chữ, hãy giữ độ tương phản đủ đọc.
 */
export const theme = {
  colors: {
    ivory: '#fcf2ee', // nền chính (kem hồng nhạt)
    cream: '#f6e6e0', // nền phụ (các section xen kẽ)
    ink: '#3a1f24', // chữ chính
    'ink-soft': '#6d5a5c', // chữ phụ
    champagne: '#b48a52', // đường viền, hoạ tiết
    'champagne-dark': '#86612f', // chữ nhấn nhỏ (đủ tương phản)
    'champagne-light': '#ecd9b8',
    wine: '#6e0e27', // màu đỏ chủ đạo (phong bì, nút, tiêu đề phụ, khối đếm ngược)
    blush: '#f2d5d0',
    sage: '#8a9680',
  },
  fonts: {
    serif: '"Cormorant Garamond", "Playfair Display", Georgia, "Times New Roman", serif',
    sans: '"Be Vietnam Pro", system-ui, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
  },
} as const;

export function applyTheme(): void {
  const root = document.documentElement;
  for (const [name, value] of Object.entries(theme.colors)) {
    root.style.setProperty(`--color-${name}`, value);
  }
  root.style.setProperty('--font-serif', theme.fonts.serif);
  root.style.setProperty('--font-sans', theme.fonts.sans);
}
