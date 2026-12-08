'use client';
import Link from 'next/link';
import { useState } from 'react';
import AccountBar from '@/components/AccountBar';
import Shell from '@/components/Shell';
import { Complaint, deviceId, send, useAuth, useData } from '@/lib/client';
export default function Community() {
  const { user } = useAuth();
  const { data, error, load } = useData<Complaint[]>(() => '/api/complaints');
  const [tab, setTab] = useState('All');
  const [msg, setMsg] = useState('');
  const act = (p: Promise<unknown>) => p.then(() => { setMsg(''); load(); }).catch(e => setMsg(e.message));
  const verify = (id: string, kind: string) => act(send(`/api/complaints/${id}/verify`, { device_id: user?.id ?? deviceId(), kind }));
  const comment = (id: string) => { const body = window.prompt('Your comment'); if (body) act(send(`/api/complaints/${id}/comments`, { body })); };
  return (
    <Shell title="Reports around you.">
      <AccountBar action={<Link href="/report" className="btn py-2">Report an issue</Link>} />
      <div className="flex flex-wrap gap-2">{['All', 'Submitted', 'Assigned', 'In Progress', 'Resolved'].map(t =>
        <button key={t} onClick={() => setTab(t)} className={tab === t ? 'btn py-2' : 'btn-light'}>{t}</button>)}</div>
      <p role="alert">{error || msg}</p>
      {data?.filter(c => tab === 'All' || c.status === tab).map(c => (
        <article key={c.id} className="card space-y-3">
          <div className="flex justify-between gap-3">
            <div>
              <b>{c.location}</b>
              <p className="text-xs text-ink/70">Reported by {c.reporter_name || 'Community member'}</p>
            </div>
            <span className="h-fit rounded-full bg-mist px-3 py-1 text-sm">{c.status}</span>
          </div>
          {c.photos[0] && <img src={c.photos[0]} alt={c.category} className="max-h-96 w-full rounded-xl object-cover" />}
          <p className="font-bold text-olive">{c.category} | {c.id}</p><p>{c.description}</p>
          <p className="text-sm">{c.verifications[0]?.count ?? 0} verifications, {c.comments[0]?.count ?? 0} comments</p>
          <div className="flex flex-wrap gap-2">
            <button className="btn-light" onClick={() => verify(c.id, 'started')}>Cleaning started</button>
            <button className="btn-light" onClick={() => verify(c.id, 'completed')}>Cleaning completed</button>
            <button className="btn-light" onClick={() => comment(c.id)}>Comment</button>
          </div>
        </article>
      ))}
    </Shell>
  );
}
