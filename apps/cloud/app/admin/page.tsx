'use client';

import { useCallback, useEffect, useState } from 'react';

/**
 * The review console.
 *
 * It is a page rather than an app screen for one reason: reviewing a catalogue
 * is a desk job, done with a keyboard, and a browser tab is where that happens.
 * It talks to the same API the app does and signs in the same way — an emailed
 * link, no password — with the session in an httpOnly cookie.
 */

type Review = {
  record_id: string;
  name: string;
  country: string | null;
  source_url: string | null;
  review_due_at: string | null;
  status: 'pending' | 'approved' | 'changes';
  note: string | null;
  reviewer: string | null;
  updated_at: string;
};

type Session = { signedIn: boolean; account?: { email: string; owner: boolean } };

const ink = '#1D1613';
const muted = '#6B5750';
const ember = '#AF4326';
const emberStrong = '#7C2B16';
const hairline = '#E3D2C5';
const gold = '#7C5A14';

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    credentials: 'include',
    headers: { 'content-type': 'application/json', ...(init?.headers ?? {}) },
  });
  const body = (await response.json().catch(() => ({}))) as T & { error?: string };
  if (!response.ok) throw new Error(body.error ?? `Request failed (${response.status})`);
  return body;
}

export default function AdminPage() {
  const [session, setSession] = useState<Session | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [filter, setFilter] = useState<'all' | 'pending' | 'changes'>('pending');
  const [email, setEmail] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const current = await api<Session>('/api/auth/session');
    setSession(current);
    if (!current.signedIn || !current.account?.owner) return;
    const query = filter === 'all' ? '' : `?status=${filter}`;
    const data = await api<{ reviews: Review[]; counts: Array<{ status: string; count: number }> }>(
      `/api/admin/reviews${query}`,
    );
    setReviews(data.reviews);
    setCounts(Object.fromEntries(data.counts.map((row) => [row.status, Number(row.count)])));
  }, [filter]);

  useEffect(() => {
    void load().catch((cause: unknown) => setError(cause instanceof Error ? cause.message : 'Could not load'));
  }, [load]);

  async function requestLink(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api('/api/auth/request', { method: 'POST', body: JSON.stringify({ email }) });
      setNotice(`If ${email} can receive mail, a sign-in link is on its way. It works once, for 30 minutes.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not send the link');
    } finally {
      setBusy(false);
    }
  }

  async function setStatus(review: Review, status: Review['status']) {
    setBusy(true);
    setError(null);
    try {
      await api('/api/admin/reviews', {
        method: 'POST',
        body: JSON.stringify({ recordId: review.record_id, status, note: review.note }),
      });
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save');
    } finally {
      setBusy(false);
    }
  }

  const due = (review: Review) =>
    review.review_due_at ? new Date(review.review_due_at).toDateString() : 'no date';

  return (
    <main style={{ maxWidth: '60rem', margin: '6vh auto', padding: '0 1.5rem 6rem' }}>
      <p style={{ letterSpacing: '.16em', font: '600 11px/1 system-ui', color: emberStrong, margin: 0 }}>
        MARK THE DATE · REVIEW CONSOLE
      </p>
      <h1 style={{ fontSize: 'clamp(1.7rem, 3.6vw, 2.3rem)', margin: '.5rem 0 .4rem' }}>
        Every date has a source, and every source has a date.
      </h1>
      <p style={{ color: muted, maxWidth: '44rem', marginTop: 0 }}>
        Records arrive from the app&rsquo;s own content file. A record due for review is one whose source
        has not been checked in a year — the queue below is that list, oldest deadline first.
      </p>

      {error ? (
        <p
          role="alert"
          style={{ borderLeft: `3px solid ${ember}`, padding: '.6rem .9rem', background: '#F7E9E3', color: ink }}
        >
          {error}
        </p>
      ) : null}
      {notice ? (
        <p style={{ borderLeft: `3px solid ${gold}`, padding: '.6rem .9rem', background: '#FBF3DF', color: ink }}>
          {notice}
        </p>
      ) : null}

      {!session ? (
        <p style={{ color: muted }}>Checking your session…</p>
      ) : !session.signedIn ? (
        <form onSubmit={requestLink} style={{ display: 'flex', gap: '.6rem', flexWrap: 'wrap', marginTop: '2rem' }}>
          <label style={{ display: 'grid', gap: '.35rem', flex: '1 1 20rem' }}>
            <span style={{ font: '600 .72rem/1 system-ui', letterSpacing: '.1em', textTransform: 'uppercase', color: muted }}>
              Your email
            </span>
            <input
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              style={{
                padding: '.7rem .9rem',
                border: `1px solid ${hairline}`,
                borderRadius: 10,
                background: '#fff',
                font: 'inherit',
              }}
            />
          </label>
          <button
            type="submit"
            disabled={busy}
            style={{
              alignSelf: 'end',
              padding: '.75rem 1.2rem',
              border: 0,
              borderRadius: 10,
              background: emberStrong,
              color: '#FFF6F1',
              font: '600 .95rem/1 system-ui',
              cursor: busy ? 'progress' : 'pointer',
            }}
          >
            Email me a link
          </button>
        </form>
      ) : !session.account?.owner ? (
        <p style={{ borderLeft: `3px solid ${hairline}`, padding: '.6rem .9rem', color: ink }}>
          Signed in as {session.account?.email}, which is not the owner of this catalogue. The console is
          closed to this account.
        </p>
      ) : (
        <>
          <div style={{ display: 'flex', gap: '.5rem', flexWrap: 'wrap', margin: '2rem 0 1rem' }}>
            {(['pending', 'changes', 'all'] as const).map((value) => (
              <button
                key={value}
                onClick={() => setFilter(value)}
                aria-pressed={filter === value}
                style={{
                  padding: '.45rem .9rem',
                  borderRadius: 999,
                  border: `1px solid ${filter === value ? ember : hairline}`,
                  background: filter === value ? '#F7E9E3' : 'transparent',
                  color: filter === value ? emberStrong : ink,
                  font: '600 .8rem/1 system-ui',
                  cursor: 'pointer',
                }}
              >
                {value === 'all' ? 'Everything' : value === 'pending' ? 'Pending' : 'Needs changes'}
                {value !== 'all' && counts[value] ? ` · ${counts[value]}` : ''}
              </button>
            ))}
          </div>

          {reviews.length === 0 ? (
            <p style={{ color: muted, borderTop: `1px solid ${hairline}`, paddingTop: '1.2rem' }}>
              Nothing here. Upload the catalogue from the release script to fill the queue.
            </p>
          ) : (
            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              {reviews.map((review) => (
                <li
                  key={review.record_id}
                  style={{ borderTop: `1px solid ${hairline}`, padding: '1.1rem 0', display: 'grid', gap: '.35rem' }}
                >
                  <div style={{ display: 'flex', gap: '.75rem', alignItems: 'baseline', flexWrap: 'wrap' }}>
                    <strong style={{ fontSize: '1.05rem' }}>{review.name}</strong>
                    {review.country ? (
                      <span style={{ font: '600 .7rem/1 system-ui', letterSpacing: '.08em', color: muted }}>
                        {review.country.toUpperCase()}
                      </span>
                    ) : null}
                    <span style={{ font: '500 .78rem/1 system-ui', color: gold }}>
                      Due {due(review)}
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: '.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                    {review.source_url ? (
                      <a
                        href={review.source_url}
                        target="_blank"
                        rel="noreferrer noopener"
                        style={{ color: emberStrong, fontSize: '.85rem' }}
                      >
                        Check the source
                      </a>
                    ) : (
                      <span style={{ color: ember, fontSize: '.85rem' }}>No source recorded</span>
                    )}
                    <span style={{ flex: 1 }} />
                    <button
                      onClick={() => void setStatus(review, 'changes')}
                      disabled={busy}
                      style={{
                        padding: '.35rem .8rem',
                        borderRadius: 8,
                        border: `1px solid ${hairline}`,
                        background: 'transparent',
                        font: '600 .78rem/1 system-ui',
                        cursor: 'pointer',
                      }}
                    >
                      Needs changes
                    </button>
                    <button
                      onClick={() => void setStatus(review, 'approved')}
                      disabled={busy}
                      style={{
                        padding: '.35rem .8rem',
                        borderRadius: 8,
                        border: 0,
                        background: review.status === 'approved' ? '#0E5E55' : emberStrong,
                        color: '#FFF6F1',
                        font: '600 .78rem/1 system-ui',
                        cursor: 'pointer',
                      }}
                    >
                      {review.status === 'approved' ? 'Reviewed' : 'Mark reviewed'}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </main>
  );
}
