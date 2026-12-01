/**
 * Chép văn bản vào clipboard. Dùng API hiện đại khi có (cần HTTPS), nếu không (hoặc Safari iOS từ chối)
 * thì quay về cách cũ bằng ô nhập tạm; cả hai đều phải gọi ngay trong lúc xử lý thao tác bấm của người dùng.
 * Trả về true nếu chép thành công.
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* thử cách dự phòng bên dưới */
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px;';
    document.body.appendChild(area);
    area.focus();
    area.select();
    area.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  } catch {
    return false;
  }
}
