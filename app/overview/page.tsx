'use client';
import dynamic from 'next/dynamic';
import Shell from '@/components/Shell';
import { Complaint, deviceId, useAuth, useData } from '@/lib/client';
const Map = dynamic(() => import('@/components/Map'), { ssr: false });
export default function Overview() {
  const { user, ready } = useAuth();
  const reporterId = ready ? (user?.id ?? deviceId()) : '';
  const mine = useData<Complaint[]>(() => reporterId ? `/api/complaints?reporter=${reporterId}` : null, reporterId);
  const all = useData<Complaint[]>(() => '/api/complaints');
  const feed = useData<{ id: number; message: string; complaint_id: string }[]>(
    () => reporterId ? `/api/activity?reporter=${reporterId}` : null,
    reporterId,
  );
  const list = mine.data ?? [];
  const allList = all.data ?? [];
  const n = (...s: string[]) => list.filter(c => s.includes(c.status)).length;
  const cards = [['Your reports', list.length], ['Pending', n('Submitted')], ['In progress', n('Assigned', 'In Progress')], ['Resolved', n('Resolved')]];
  const refreshAll = () => { mine.load(); all.load(); feed.load(); };
  return (
    <Shell title="Your neighbourhood today.">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink/70">
          {ready ? (user ? `Showing reports for ${user.email}` : 'Showing reports for this device (Guest mode)') : 'Loading account…'}
        </p>
        <button type="button" onClick={refreshAll} className="btn-light">Refresh</button>
      </div>
      {(mine.error || all.error || feed.error) && <p role="alert" className="text-sm font-medium text-clay">{mine.error || all.error || feed.error}</p>}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">{cards.map(([l, v]) => <div key={l} className="card">{l}<b className="block text-3xl">{v}</b></div>)}</div>
      <section className="card"><h2 className="mb-3 font-display text-xl">Report map</h2><Map items={allList} /></section>
      <section className="card"><h2 className="font-display text-xl">Recent notifications</h2>
        {feed.data?.map(a => <p key={a.id} className="border-b border-mist py-2">{a.complaint_id}: {a.message}</p>)}
        {feed.data?.length === 0 && <p>No updates yet. Report an issue to start.</p>}
      </section>
      <section className="card"><h2 className="font-display text-xl">Your recent reports</h2>
        {list.map(c => <p key={c.id} className="border-b border-mist py-2">{c.id} | {c.category} | {c.location} | {c.reporter_name || 'You'} | <b>{c.status}</b></p>)}
        {mine.data && list.length === 0 && <p className="text-ink/70">No reports submitted under this account yet.</p>}
      </section>
      <section className="card"><h2 className="font-display text-xl">All neighbourhood reports ({allList.length})</h2>
        {allList.map(c => <p key={c.id} className="border-b border-mist py-2">{c.id} | {c.category} | {c.location} | by {c.reporter_name || 'Community member'} | <b>{c.status}</b></p>)}
        {all.data && allList.length === 0 && <p className="text-ink/70">No reports yet.</p>}
      </section>
    </Shell>
  );
}
