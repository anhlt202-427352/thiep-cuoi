import { InvitationView } from '../components/InvitationView';
import { wedding } from '../config/wedding';
import { useDocumentMeta } from '../hooks/useDocumentMeta';

/** Trang chung `/` (không có link riêng → "Quý khách"). */
export function HomePage() {
  useDocumentMeta(wedding.site.title, false);
  return <InvitationView guest={null} rsvp={null} token={null} />;
}
