import { wedding } from '../config/wedding';
import { Reveal } from './Reveal';
import { SectionHeading } from './SectionHeading';

/** "Lời của chúng mình": mỗi mục trong wedding.story.items là một thẻ lời nhắn (cô dâu, chú rể). */
export function Story() {
  const t = wedding.texts.story;
  const items = wedding.story.items;
  if (items.length === 0) return null;

  return (
    <section id="story" aria-labelledby="story-title" className="section relative overflow-hidden">
      <div className="section-inner relative">
        <SectionHeading id="story-title" eyebrow="Lời nhắn" title={t.title} subtitle={t.subtitle} />
        <div className="mx-auto max-w-2xl space-y-6 md:space-y-8">
          {items.map((item, i) => (
            <Reveal key={item.title} delay={i * 120}>
              <figure className="rounded-3xl border border-champagne/40 bg-cream/60 px-6 py-8 text-center shadow-sm md:px-10 md:py-10">
                {item.label && <p className="eyebrow">{item.label}</p>}
                <blockquote className="mt-4 text-[1.02rem] leading-relaxed text-ink md:text-[1.08rem]">
                  <p className="text-balance">“{item.text}”</p>
                </blockquote>
                <figcaption className="mt-5 flex items-center justify-center gap-2 text-wine">
                  <span aria-hidden="true" className="h-px w-8 bg-champagne/70" />
                  <span className="font-serif text-3xl italic">{item.title}</span>
                  <span aria-hidden="true" className="h-px w-8 bg-champagne/70" />
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
