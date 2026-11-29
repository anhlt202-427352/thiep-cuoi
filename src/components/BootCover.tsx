import { wedding } from '../config/wedding';
import { HeartMark } from './HeartMark';

/**
 * Màn hình chờ khi mở web: nền kem + biểu tượng "T ♥ Q" đập nhẹ. Dùng chung cho mọi lúc chờ
 * (tải mã trang, tải thiệp, chuẩn bị phong bì) nên khách thấy MỘT màn hình chờ liền mạch thay vì nhiều lần nhấp nháy.
 * `hidden` = mờ dần rồi nhường chỗ cho nội dung.
 */
export function BootCover({ hidden = false }: { hidden?: boolean }) {
  return (
    <div className="boot-cover" data-hidden={hidden ? 'true' : 'false'} role="status" aria-label="Đang tải thiệp">
      <p className="boot-mark" aria-hidden="true">
        {wedding.texts.brandInitials.first}
        <HeartMark className="boot-heart mx-2 inline-block h-[0.55em] w-[0.55em] align-[0.05em]" variant="solid" />
        {wedding.texts.brandInitials.second}
      </p>
    </div>
  );
}
