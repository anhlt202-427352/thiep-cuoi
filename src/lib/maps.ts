import type { Venue } from '../types';

/** Chuỗi truy vấn bản đồ: ưu tiên toạ độ do chủ thiệp cung cấp, nếu không có thì dùng tên + địa chỉ. */
function mapQuery(venue: Venue): string {
  if (venue.coordinates) return `${venue.coordinates.lat},${venue.coordinates.lng}`;
  return [venue.name, venue.address].filter(Boolean).join(', ');
}

/** Link chỉ đường Google Maps. */
export function directionsUrl(venue: Venue): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery(venue))}`;
}

export function embedUrl(venue: Venue): string {
  return `https://www.google.com/maps?q=${encodeURIComponent(mapQuery(venue))}&hl=vi&output=embed`;
}
