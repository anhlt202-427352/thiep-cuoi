import { wedding } from '../config/wedding';
import { parseVideoUrl } from '../lib/video';
import type { Guest, RSVP, SectionKey } from '../types';
import { BackToTop } from './BackToTop';
import { RosePetals } from './RosePetals';
import { EnvelopeIntro } from './EnvelopeIntro';
import { CountdownSection } from './CountdownSection';
import { Family } from './Family';
import { Footer } from './Footer';
import { Gallery } from './Gallery';
import { GuestInvitation } from './GuestInvitation';
import { Guestbook } from './Guestbook';
import { Hero } from './Hero';
import { NavBar } from './NavBar';
import { Rsvp } from './Rsvp';
import { Story } from './Story';
import { Timeline } from './Timeline';
import { Venue } from './Venue';
import { VideoSection } from './VideoSection';

interface Props {
  guest: Guest | null;
  rsvp: RSVP | null;
  /** Token của link cá nhân (null khi xem trang chung) */
  token: string | null;
  includeDrafts?: boolean;
  previewNote?: string;
}

/** Các section thực sự hiển thị = bật trong sectionVisibility VÀ có dữ liệu. */
function activeSections(): SectionKey[] {
  const v = wedding.sectionVisibility;
  const has: Record<SectionKey, boolean> = {
    family: true,
    story: wedding.story.items.length > 0,
    countdown: true,
    timeline: true,
    venue: true,
    gallery: wedding.gallery.length > 0,
    video: parseVideoUrl(wedding.video.url) !== null,
    rsvp: true,
    guestbook: true,
  };
  const order: SectionKey[] = ['family', 'story', 'countdown', 'timeline', 'venue', 'gallery', 'video', 'rsvp', 'guestbook'];
  return order.filter((k) => v[k] && has[k]);
}

/** Một giao diện duy nhất cho cả trang chung `/` và thiệp cá nhân `/invite/:token`. */
export function InvitationView({ guest, rsvp, token, includeDrafts = false, previewNote }: Props) {
  const sections = activeSections();
  const show = (k: SectionKey) => sections.includes(k);

  return (
    <>
      {wedding.featureFlags.fallingPetals && <RosePetals />}
      <NavBar sections={sections} />
      <main>
        {wedding.featureFlags.envelope && <EnvelopeIntro />}
        <Hero guest={guest} includeDrafts={includeDrafts} />
        <GuestInvitation guest={guest} includeDrafts={includeDrafts} previewNote={previewNote} />
        {show('family') && <Family guest={guest} />}
        {show('story') && <Story />}
        {show('countdown') && <CountdownSection guest={guest} />}
        {show('timeline') && <Timeline guest={guest} includeDrafts={includeDrafts} />}
        {show('venue') && <Venue guest={guest} includeDrafts={includeDrafts} />}
        {show('gallery') && <Gallery />}
        {show('video') && <VideoSection />}
        {show('rsvp') && <Rsvp guest={guest} initialRsvp={rsvp} token={token} />}
        {show('guestbook') && <Guestbook guest={guest} token={token} />}
      </main>
      <Footer guest={guest} />
      {wedding.featureFlags.backToTop && <BackToTop />}
    </>
  );
}
