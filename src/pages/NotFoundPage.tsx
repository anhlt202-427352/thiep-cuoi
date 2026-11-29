import { Link } from 'react-router-dom';
import { HeartMark } from '../components/HeartMark';
import { Divider } from '../components/Ornaments';
import { wedding } from '../config/wedding';
import { useDocumentMeta } from '../hooks/useDocumentMeta';

export function NotFoundPage() {
  const t = wedding.texts.errors;
  useDocumentMeta(wedding.site.title, true);
  return (
    <main className="flex min-h-svh flex-col items-center justify-center px-6 text-center">
      <p className="font-serif text-4xl text-wine">
        {wedding.texts.brandInitials.first}
        <HeartMark className="mx-2 inline-block h-[0.55em] w-[0.55em] align-[0.05em]" />
        {wedding.texts.brandInitials.second}
      </p>
      <Divider className="my-6" />
      <h1 className="text-3xl md:text-4xl">{t.notFoundTitle}</h1>
      <p className="mt-4 text-ink-soft">{t.notFoundText}</p>
      {wedding.featureFlags.generalPage && <Link to="/" className="btn btn-primary mt-8">{t.backHome}</Link>}
    </main>
  );
}
