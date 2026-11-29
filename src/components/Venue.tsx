import { Check, Copy, ExternalLink, MapPin, Navigation } from 'lucide-react';
import { useState } from 'react';
import { wedding } from '../config/wedding';
import { visibleEvents } from '../lib/events';
import { directionsUrl, embedUrl } from '../lib/maps';
import { venuesFor, type VenueWithEvents } from '../lib/venues';
import type { Guest } from '../types';
import { Reveal } from './Reveal';
import { SectionHeading } from './SectionHeading';

interface Props {
  guest: Guest | null;
  includeDrafts?: boolean;
}

/** Hiện địa điểm theo lịch của khách: khách nhà gái thấy nhà gái, khách nhà trai thấy nhà trai. */
export function Venue({ guest, includeDrafts = false }: Props) {
  const t = wedding.texts.venue;
  const venues = venuesFor(visibleEvents(wedding.events, guest, includeDrafts), wedding);
  if (venues.length === 0) return null;

  return (
    <section id="venue" aria-labelledby="venue-title" className="section">
      <div className="section-inner">
        <SectionHeading id="venue-title" eyebrow="Địa điểm" title={t.title} subtitle={t.subtitle} />
        <div className="space-y-8 md:space-y-10">
          {venues.map((v) => (
            <VenueBlock key={v.venue.id} item={v} showHost={!guest} />
          ))}
        </div>
      </div>
    </section>
  );
}

function VenueBlock({ item, showHost }: { item: VenueWithEvents; showHost: boolean }) {
  const { venue, events } = item;
  const t = wedding.texts.venue;
  const [showMap, setShowMap] = useState(false);
  const [copied, setCopied] = useState(false);
  const host = events[0] ? wedding.texts.hosts[events[0].audience] : '';

  async function copyAddress() {
    try {
      await navigator.clipboard.writeText(`${venue.name}, ${venue.address}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* trình duyệt không cho sao chép */
    }
  }

  return (
    <div className="grid items-stretch gap-6 md:grid-cols-2 md:gap-10" data-testid="venue-block">
      <Reveal>
        <div className="card flex h-full flex-col justify-center px-6 py-10 text-center md:px-10">
          <MapPin className="mx-auto h-7 w-7 text-wine" aria-hidden="true" />
          {showHost && host && venue.name !== host && <p className="eyebrow mt-3">{host}</p>}
          <h3 className="mt-3 text-3xl text-wine md:text-4xl">{venue.name}</h3>
          <p className="mt-3 text-[0.97rem] text-ink-soft">{venue.address}</p>
          {venue.note && <p className="mt-3 text-sm text-ink-soft">{venue.note}</p>}
          <ul className="mt-4 space-y-0.5 text-sm text-ink">
            {events.map((e) => (
              <li key={e.id}>
                {e.time === '00:00' ? '—' : e.time} · {e.title}
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
            <a href={directionsUrl(venue)} target="_blank" rel="noopener noreferrer" className="btn btn-primary w-full sm:w-auto">
              <Navigation className="h-4 w-4" aria-hidden="true" /> {t.directions}
            </a>
            <button type="button" onClick={copyAddress} className="btn btn-ghost w-full sm:w-auto">
              {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
              <span aria-live="polite">{copied ? t.copied : t.copyAddress}</span>
            </button>
          </div>
        </div>
      </Reveal>

      <Reveal delay={150}>
        <div className="card relative h-full min-h-[18rem] overflow-hidden">
          {showMap ? (
            <iframe title={`Bản đồ ${venue.name}`} src={embedUrl(venue)} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="absolute inset-0 h-full w-full border-0" />
          ) : (
            <div className="flex h-full min-h-[18rem] flex-col items-center justify-center gap-4 bg-[linear-gradient(135deg,var(--color-cream),var(--color-blush))] p-6 text-center">
              <MapArt />
              <button type="button" onClick={() => setShowMap(true)} className="btn btn-ghost bg-ivory/80">{t.showMap}</button>
              <p className="max-w-xs text-xs text-ink-soft">{t.mapLoading}</p>
            </div>
          )}
          {showMap && (
            <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2">
              <button type="button" onClick={() => setShowMap(false)} className="btn btn-ghost !min-h-10 bg-ivory/95 !py-1.5 text-sm">{t.hideMap}</button>
              <a href={directionsUrl(venue)} target="_blank" rel="noopener noreferrer" className="btn btn-primary !min-h-10 !py-1.5 text-sm">
                <ExternalLink className="h-4 w-4" aria-hidden="true" /> {t.openInMaps}
              </a>
            </div>
          )}
        </div>
      </Reveal>
    </div>
  );
}

/** Minh hoạ bản đồ trừu tượng (không phải vị trí thật). */
function MapArt() {
  return (
    <svg aria-hidden="true" viewBox="0 0 200 120" className="h-28 w-48 text-champagne" fill="none" stroke="currentColor" strokeWidth="1.2">
      <path d="M0 80C40 60 60 100 100 80S160 50 200 70" opacity=".6" />
      <path d="M0 40C30 30 70 50 110 30S170 20 200 35" opacity=".4" />
      <path d="M60 0v120M130 0v120" strokeDasharray="3 5" opacity=".4" />
      <path d="M100 18c-12 0-21 9-21 21 0 16 21 37 21 37s21-21 21-37c0-12-9-21-21-21z" fill="var(--color-wine)" stroke="none" />
      <circle cx="100" cy="39" r="7" fill="var(--color-ivory)" stroke="none" />
    </svg>
  );
}
