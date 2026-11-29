/**
 * Sinh token ngẫu nhiên bằng bộ sinh số an toàn của hệ điều hành (crypto.getRandomValues).
 * KHÔNG dùng Math.random() cho token. 9 byte ≈ 72 bit → 12 ký tự, rất khó đoán.
 */
export function generateToken(bytes = 9): string {
  const buf = new Uint8Array(bytes);
  globalThis.crypto.getRandomValues(buf);
  let binary = '';
  for (const b of buf) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export const TOKEN_PATTERN = /^[A-Za-z0-9_-]{8,64}$/;

export function isPlausibleToken(token: string): boolean {
  return TOKEN_PATTERN.test(token);
}
