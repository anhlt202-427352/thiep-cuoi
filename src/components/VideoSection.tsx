import { Play } from 'lucide-react';
import { useState } from 'react';
import { wedding } from '../config/wedding';
import { parseVideoUrl } from '../lib/video';
import { Reveal } from './Reveal';
import { SectionHeading } from './SectionHeading';

/** Chỉ hiện khi `video.url` hợp lệ. Video chỉ tải khi bấm phát, không tự phát tiếng. */
export function VideoSection() {
  const source = parseVideoUrl(wedding.video.url);
  const t = wedding.texts.video;
  const [playing, setPlaying] = useState(false);
  if (!source) return null;

  return (
    <section id="video" aria-labelledby="video-title" className="section">
      <div className="section-inner max-w-3xl">
        <SectionHeading id="video-title" eyebrow="Kỷ niệm" title={t.title} subtitle={t.subtitle} />
        <Reveal>
          <div className="card relative aspect-video overflow-hidden bg-ink">
            {source.kind === 'file' ? (
              <video className="h-full w-full" controls preload="none" playsInline src={source.src} title={wedding.video.title} />
            ) : playing ? (
              <iframe title={wedding.video.title} src={source.embed} allow="accelerometer; encrypted-media; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" className="absolute inset-0 h-full w-full border-0" />
            ) : (
              <button type="button" onClick={() => setPlaying(true)} className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[linear-gradient(135deg,#3a1f24,#6e0e27)] text-ivory">
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white/15 ring-1 ring-champagne-light"><Play className="h-7 w-7 translate-x-0.5" aria-hidden="true" /></span>
                <span className="text-sm tracking-wide">{t.play}</span>
              </button>
            )}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
