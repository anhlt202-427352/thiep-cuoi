import { InvitationView } from '../components/InvitationView';
import { wedding } from '../config/wedding';
import { useDocumentMeta } from '../hooks/useDocumentMeta';

/**
 * Trang chung `/` (không có link riêng → "Quý khách").
 * Khi featureFlags.generalPage = false: trang trống, không lộ nội dung và không cho công cụ tìm kiếm lập chỉ mục.
 */
export function HomePage() {
  const open = wedding.featureFlags.generalPage;
  useDocumentMeta(open ? wedding.site.title : null, !open);
  if (!open) return <main className="min-h-svh bg-ivory" aria-hidden="true" />;
  return <InvitationView guest={null} rsvp={null} token={null} />;
}
