import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BootCover } from '../components/BootCover';
import { InvitationView } from '../components/InvitationView';
import { HeartMark } from '../components/HeartMark';
import { Divider } from '../components/Ornaments';
import { wedding } from '../config/wedding';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { loadInvitation } from '../services/invitationService';
import type { InvitationData } from '../services/types';

type State = { kind: 'loading' } | { kind: 'ready'; data: InvitationData } | { kind: 'invalid' } | { kind: 'error' };

/** Thiệp cá nhân `/invite/:token`: tra token → hiện đúng tên khách, lịch mời, số người tối đa. */
export function InvitePage() {
  const { token = '' } = useParams();
  const [state, setState] = useState<State>({ kind: 'loading' });
  const [attempt, setAttempt] = useState(0);
  // Link cá nhân không được lập chỉ mục bởi công cụ tìm kiếm
  useDocumentMeta(wedding.site.title, true);

  useEffect(() => {
    let cancelled = false;
    loadInvitation(token)
      .then((data) => {
        if (!cancelled) setState(data ? { kind: 'ready', data } : { kind: 'invalid' });
      })
      .catch(() => {
        if (!cancelled) setState({ kind: 'error' });
      });
    return () => {
      cancelled = true;
    };
  }, [token, attempt]);

  if (state.kind === 'ready') {
    return (
      <InvitationView guest={state.data.guest} rsvp={state.data.rsvp} token={token} />
    );
  }

  if (state.kind === 'loading') return <BootCover />;

  const t = wedding.texts.errors;
  return (
    <main className="flex min-h-svh flex-col items-center justify-center px-6 text-center">
      <p className="font-serif text-4xl text-wine">
        {wedding.texts.brandInitials.first}
        <HeartMark className="mx-2 inline-block h-[0.55em] w-[0.55em] align-[0.05em]" />
        {wedding.texts.brandInitials.second}
      </p>
      <Divider className="my-6" />
      {state.kind === 'invalid' && (
        <>
          <h1 className="text-3xl text-ink md:text-4xl">{t.invalidInviteTitle}</h1>
          <p className="mt-4 max-w-md text-ink-soft">{t.invalidInviteText}</p>
          {wedding.featureFlags.generalPage && <Link to="/" className="btn btn-primary mt-8">{t.backHome}</Link>}
        </>
      )}
      {state.kind === 'error' && (
        <>
          <p role="alert" className="max-w-md text-ink-soft">{t.loadFailed}</p>
          <button type="button" className="btn btn-primary mt-8" onClick={() => { setState({ kind: 'loading' }); setAttempt((a) => a + 1); }}>{t.retry}</button>
        </>
      )}
    </main>
  );
}
