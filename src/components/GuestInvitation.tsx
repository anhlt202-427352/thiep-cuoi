import { CalendarHeart } from 'lucide-react';
import { wedding } from '../config/wedding';
import { formatShortDate } from '../lib/date';
import { visibleEvents } from '../lib/events';
import type { Guest, GuestGroup } from '../types';
import { Divider } from './Ornaments';
import { fillTemplate } from '../lib/message';
import { FitLine } from './FitLine';
import { Reveal } from './Reveal';

const GROUP_LABEL: Record<GuestGroup, string> = {
  groom: 'Khách nhà trai',
  bride: 'Khách nhà gái',
  both: 'Khách của hai gia đình',
};

interface Props {
  guest: Guest | null;
  includeDrafts?: boolean;
  previewNote?: string;
}

/** Lời mời cá nhân hoá. Khách xem chung (không có link riêng) thấy "Quý khách". */
export function GuestInvitation({ guest, includeDrafts = false, previewNote }: Props) {
  const t = wedding.texts.invitation;
  const salutation = guest?.salutation ?? t.defaultSalutation;
  const name = guest?.displayName ?? t.generalGuestName;
  const message = fillTemplate(guest?.customMessage ?? (guest ? t.groupMessages[guest.guestGroup] : undefined) ?? t.defaultMessage, guest, wedding);
  const events = visibleEvents(wedding.events, guest, includeDrafts);

  return (
    <section id="invitation" aria-labelledby="invitation-title" className="section !pt-6 md:!pt-10">
      <Reveal className="section-inner">
        <div className="card relative mx-auto max-w-2xl px-6 py-12 text-center md:px-14 md:py-16">
          <p className="eyebrow">{salutation}</p>
          <h2 id="invitation-title" className="mt-4 font-serif text-4xl text-wine md:text-6xl" data-testid="guest-name">
            <FitLine>{name}</FitLine>
            {guest?.displaySuffix && (
              <span className="mt-1 block text-balance font-serif text-xl italic text-champagne-dark md:text-3xl" data-testid="guest-suffix">
                {guest.displaySuffix}
              </span>
            )}
          </h2>
          <Divider className="mt-6" />
          <p className="mx-auto mt-6 max-w-md text-[0.97rem] text-ink-soft">{message}</p>

          {guest && (
            <p className="mt-5 inline-block rounded-full bg-blush/70 px-4 py-1.5 text-xs tracking-wide text-ink" data-testid="guest-group">
              {GROUP_LABEL[guest.guestGroup]}
            </p>
          )}

          {events.length > 0 && (
            <div className="mt-8 border-t border-champagne/30 pt-6">
              <p className="mb-3 flex items-center justify-center gap-2 text-xs uppercase tracking-[0.2em] text-champagne-dark">
                <CalendarHeart className="h-4 w-4" aria-hidden="true" /> {t.invitedLabel}
              </p>
              <ul className="flex flex-wrap justify-center gap-2">
                {events.map((e) => (
                  <li key={e.id} className="rounded-full border border-champagne/60 bg-ivory px-3.5 py-1.5 text-[0.82rem] text-ink">
                    {e.title} · {e.time === '00:00' ? 'giờ sẽ cập nhật' : e.time} · {formatShortDate(e.date)}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {previewNote && <p className="mt-6 text-xs text-champagne-dark">{previewNote}</p>}
        </div>
      </Reveal>
    </section>
  );
}
