import { Divider } from './Ornaments';
import { Reveal } from './Reveal';

interface Props {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  light?: boolean;
  id?: string;
}

export function SectionHeading({ eyebrow, title, subtitle, light = false, id }: Props) {
  return (
    <Reveal className="mx-auto mb-12 max-w-2xl text-center md:mb-16">
      {eyebrow && <p className={`eyebrow mb-3 ${light ? '!text-champagne-light' : ''}`}>{eyebrow}</p>}
      <h2 id={id} className={`text-4xl md:text-5xl ${light ? 'text-ivory' : 'text-ink'}`}>
        {title}
      </h2>
      <Divider className={`mt-5 ${light ? '!text-champagne-light' : ''}`} />
      {subtitle && <p className={`mt-5 text-[0.95rem] ${light ? 'text-champagne-light' : 'text-ink-soft'}`}>{subtitle}</p>}
    </Reveal>
  );
}
