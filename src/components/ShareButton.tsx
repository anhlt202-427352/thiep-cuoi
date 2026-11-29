import { Check, Share2 } from 'lucide-react';
import { useState } from 'react';
import { wedding } from '../config/wedding';

/** Chia sẻ link THIỆP CHUNG (không kèm token cá nhân, để không lộ link riêng của khách). */
export function ShareButton({ className = 'btn btn-ghost' }: { className?: string }) {
  const [copied, setCopied] = useState(false);
  const names = `${wedding.couple.groom.displayName} & ${wedding.couple.bride.displayName}`;
  const t = wedding.texts.share;

  async function share() {
    const url = window.location.origin + '/';
    const text = t.text.replace('{names}', names);
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({ title: wedding.site.title, text, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      /* người dùng huỷ chia sẻ */
    }
  }

  return (
    <button type="button" onClick={share} className={className}>
      {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Share2 className="h-4 w-4" aria-hidden="true" />}
      <span aria-live="polite">{copied ? t.copied : t.share}</span>
    </button>
  );
}
