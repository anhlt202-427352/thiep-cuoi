import { wedding } from '../config/wedding';
import { brideFirst } from '../lib/venues';
import type { Guest } from '../types';
import { Divider } from './Ornaments';
import { Reveal } from './Reveal';
import { SectionHeading } from './SectionHeading';

export function Family({ guest }: { guest: Guest | null }) {
  const { groom, bride } = wedding.couple;
  const t = wedding.texts.family;

  const groomSide = { side: t.groomSide, role: t.groomRole, relation: t.sonOf, person: groom };
  const brideSide = { side: t.brideSide, role: t.brideRole, relation: t.daughterOf, person: bride };
  // Khách nhà gái thấy nhà gái trước (theo thông lệ thiệp mời của mỗi bên)
  const sides = brideFirst(guest) ? [brideSide, groomSide] : [groomSide, brideSide];

  return (
    <section id="family" aria-labelledby="family-title" className="section bg-cream/60">
      <div className="section-inner">
        <SectionHeading id="family-title" eyebrow="Hai họ" title={t.title} subtitle={t.subtitle} />
        <div className="grid gap-6 md:grid-cols-2 md:gap-10">
          {sides.map(({ side, role, relation, person }, i) => (
            <Reveal key={side} delay={i * 150}>
              <article className="card h-full px-6 py-10 text-center md:px-10">
                <p className="eyebrow">{side}</p>
                <div className="mt-6 space-y-1 font-serif text-[1.35rem] text-ink">
                  <p><span className="text-sm text-ink-soft">{t.fatherLabel} </span>{person.father}</p>
                  <p><span className="text-sm text-ink-soft">{t.motherLabel} </span>{person.mother}</p>
                </div>
                <Divider className="my-7" />
                <p className="text-xs uppercase tracking-[0.22em] text-ink-soft">{role} · {relation}</p>
                <p className="mt-2 font-serif text-3xl text-wine md:text-4xl">{person.fullName}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
