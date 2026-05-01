'use client';

import { FormEvent, useState } from 'react';
import { BottomNav } from '@/components/nav';

type ReportItem = {
  id: string;
  listing_id: string;
  reason: string;
  score: number;
  status: string;
  created_at: string;
  reporter_type: string;
  notes: string | null;
  listing: {
    id: string;
    title: string;
    category: string;
    organizer: string;
    created_at: string;
  } | null;
};

export default function AdminFlaggedPage() {
  const [key, setKey] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [reports, setReports] = useState<ReportItem[]>([]);

  async function loadReports(event: FormEvent) {
    event.preventDefault();
    if (!key.trim()) return;

    setLoading(true);
    setError('');

    try {
      const response = await fetch(`/api/admin/flagged?key=${encodeURIComponent(key.trim())}`);
      const payload = await response.json();
      if (!response.ok) {
        setError(payload?.error || 'Unable to load reports');
        setReports([]);
        return;
      }

      setReports((payload?.reports || []) as ReportItem[]);
    } catch {
      setError('Network error while loading reports');
      setReports([]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto min-h-screen max-w-6xl px-4 pb-28 pt-4 sm:px-6 lg:px-8">
      <section className="rounded-[2rem] border border-white/10 bg-white/5 p-6 shadow-soft">
        <p className="text-sm uppercase tracking-[0.4em] text-amber-200/80">Admin</p>
        <h1 className="mt-3 text-3xl font-semibold text-white">Flagged and spam review</h1>
        <p className="mt-2 text-slate-300">Use your admin dashboard key to review auto-flagged listings.</p>

        <form onSubmit={loadReports} className="mt-5 flex flex-col gap-3 md:flex-row md:items-center">
          <input
            type="password"
            value={key}
            onChange={(event) => setKey(event.target.value)}
            placeholder="Enter ADMIN_DASHBOARD_KEY"
            className="w-full rounded-2xl border border-white/10 bg-slate-900 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500 md:max-w-md"
          />
          <button
            type="submit"
            disabled={loading}
            className="rounded-2xl bg-amber-400 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-amber-300 disabled:opacity-50"
          >
            {loading ? 'Loading...' : 'Load flagged listings'}
          </button>
        </form>

        {error ? <p className="mt-3 text-sm text-rose-300">{error}</p> : null}
      </section>

      <section className="mt-6 grid gap-4">
        {reports.length === 0 ? (
          <div className="rounded-3xl border border-white/10 bg-white/5 p-6 text-slate-300 shadow-soft">
            No flagged reports loaded yet.
          </div>
        ) : (
          reports.map((report) => (
            <article key={report.id} className="rounded-3xl border border-white/10 bg-white/5 p-5 shadow-soft">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
                <span className="rounded-full bg-rose-500/20 px-3 py-1 text-rose-200">Score: {report.score}</span>
                <span className="rounded-full bg-white/10 px-3 py-1">{report.status}</span>
                <span className="rounded-full bg-white/10 px-3 py-1">{report.reporter_type}</span>
                <span className="rounded-full bg-white/10 px-3 py-1">{new Date(report.created_at).toLocaleString()}</span>
              </div>

              <h2 className="mt-3 text-lg font-semibold text-white">{report.listing?.title || 'Unknown listing'}</h2>
              <p className="mt-1 text-sm text-slate-300">Reasons: {report.reason}</p>

              <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-300">
                <span className="rounded-full bg-white/10 px-3 py-1">Listing ID: {report.listing_id}</span>
                {report.listing?.category ? <span className="rounded-full bg-white/10 px-3 py-1">{report.listing.category}</span> : null}
                {report.listing?.organizer ? <span className="rounded-full bg-white/10 px-3 py-1">{report.listing.organizer}</span> : null}
              </div>
            </article>
          ))
        )}
      </section>

      <BottomNav />
    </main>
  );
}
