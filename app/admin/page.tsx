'use client';
import dynamic from 'next/dynamic';
import { useMemo, useState } from 'react';
import AdminUsers from '@/components/AdminUsers';
import Shell from '@/components/Shell';
import { api, Complaint, ComplaintDetail, send, useData } from '@/lib/client';

const Map = dynamic(() => import('@/components/Map'), { ssr: false });
const STATUSES = ['Submitted', 'Assigned', 'In Progress', 'Resolved'] as const;

const statusStyle: Record<string, string> = {
  Submitted: 'bg-clay/15 text-clay',
  Assigned: 'bg-olive/15 text-olive',
  'In Progress': 'bg-mustard/20 text-ink',
  Resolved: 'bg-forest text-white',
};

export default function Admin() {
  const [section, setSection] = useState<'reports' | 'users'>('reports');
  const { data, error, load } = useData<Complaint[]>(() => '/api/complaints');
  const [statusFilter, setStatusFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [query, setQuery] = useState('');
  const [showMap, setShowMap] = useState(true);
  const [msg, setMsg] = useState('');
  const [savingId, setSavingId] = useState('');
  const [teams, setTeams] = useState<Record<string, string>>({});
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [details, setDetails] = useState<Record<string, ComplaintDetail>>({});

  const list = data ?? [];

  const counts = useMemo(() => {
    const byStatus: Record<string, number> = { Submitted: 0, Assigned: 0, 'In Progress': 0, Resolved: 0 };
    for (const c of list) byStatus[c.status] = (byStatus[c.status] ?? 0) + 1;
    const total = list.length;
    const resolutionRate = total ? Math.round((byStatus.Resolved / total) * 100) : 0;
    return { total, byStatus, resolutionRate };
  }, [list]);

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(list.map(c => c.category))).sort()],
    [list],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return list.filter(c => {
      if (statusFilter !== 'All' && c.status !== statusFilter) return false;
      if (categoryFilter !== 'All' && c.category !== categoryFilter) return false;
      if (!q) return true;
      return [c.id, c.category, c.description, c.location, c.ward ?? '', c.team ?? '', c.reporter_name ?? '']
        .some(v => v.toLowerCase().includes(q));
    });
  }, [list, statusFilter, categoryFilter, query]);

  async function patchComplaint(id: string, body: { status?: string; team?: string }) {
    setSavingId(id);
    setMsg('');
    try {
      await send(`/api/complaints/${id}`, body, 'PATCH');
      load();
      if (expandedId === id) {
        const fresh = await api(`/api/complaints/${id}`);
        setDetails(prev => ({ ...prev, [id]: fresh }));
      }
      setMsg(`Updated ${id}.`);
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setSavingId('');
    }
  }

  async function toggleDetails(id: string) {
    if (expandedId === id) {
      setExpandedId(null);
      return;
    }
    setExpandedId(id);
    try {
      const detail = await api(`/api/complaints/${id}`);
      setDetails(prev => ({ ...prev, [id]: detail }));
    } catch (e) {
      setMsg((e as Error).message);
    }
  }

  const cards = [
    ['Total reports', counts.total],
    ['Pending (Submitted)', counts.byStatus.Submitted],
    ['Active (Assigned / In Progress)', counts.byStatus.Assigned + counts.byStatus['In Progress']],
    ['Resolved', `${counts.byStatus.Resolved} (${counts.resolutionRate}%)`],
  ];

  return (
    <Shell title="Admin">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setSection('reports')}
            className={section === 'reports' ? 'btn py-2' : 'btn-light'}
          >
            Monitor reports
          </button>
          <button
            type="button"
            onClick={() => setSection('users')}
            className={section === 'users' ? 'btn py-2' : 'btn-light'}
          >
            User logins
          </button>
        </div>
        {section === 'reports' && (
          <div className="flex gap-2">
            <button type="button" onClick={() => setShowMap(v => !v)} className="btn-light">
              {showMap ? 'Hide map' : 'Show map'}
            </button>
            <button type="button" onClick={load} className="btn-light">Refresh</button>
          </div>
        )}
      </div>

      {section === 'users' ? (
        <AdminUsers />
      ) : (
        <>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {cards.map(([label, value]) => (
          <div key={label} className="card">
            <span className="text-sm text-ink/70">{label}</span>
            <b className="mt-1 block text-2xl">{value}</b>
          </div>
        ))}
      </div>

      {showMap && (
        <section className="card">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-xl">Reported locations</h2>
            <span className="text-sm text-ink/70">{filtered.filter(c => c.lat != null && c.lng != null).length} pinned</span>
          </div>
          <Map items={filtered} />
        </section>
      )}

      <section className="card space-y-4">
        <div className="flex flex-wrap gap-2">
          {(['All', ...STATUSES] as const).map(s => {
            const count = s === 'All' ? counts.total : counts.byStatus[s];
            return (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(s)}
                className={statusFilter === s ? 'btn py-2' : 'btn-light'}
              >
                {s} ({count})
              </button>
            );
          })}
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <input
            type="search"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search by ID, user name, location, ward, category, or team"
            className="field"
          />
          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={e => setCategoryFilter(e.target.value)}
            className="field"
          >
            {categories.map(cat => (
              <option key={cat} value={cat}>{cat === 'All' ? 'All categories' : cat}</option>
            ))}
          </select>
        </div>
      </section>

      {(error || msg) && <p role="alert" className="text-sm font-medium text-clay">{error || msg}</p>}

      {!data && !error && <p className="card">Loading reports…</p>}
      {data && filtered.length === 0 && <p className="card">No reports match the current filters.</p>}

      <div className="space-y-4">
        {filtered.map(c => {
          const teamValue = teams[c.id] ?? c.team ?? '';
          const detail = details[c.id];
          const isExpanded = expandedId === c.id;
          return (
            <article key={c.id} className="card space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <b className="text-lg">{c.id}</b>
                    <span className={`rounded-full px-3 py-1 text-xs font-bold ${statusStyle[c.status] ?? 'bg-mist'}`}>
                      {c.status}
                    </span>
                    <span className="rounded-full bg-mist px-3 py-1 text-xs font-medium text-olive">{c.category}</span>
                    {c.ward && <span className="text-xs text-ink/70">Ward: {c.ward}</span>}
                  </div>
                  <p className="font-medium">{c.location}</p>
                  <p className="text-xs text-ink/70">Reported by {c.reporter_name || 'Community member'}</p>
                  {c.created_at && (
                    <p className="text-xs text-ink/60">
                      Submitted {new Date(c.created_at).toLocaleString()}
                      {c.lat != null && c.lng != null ? ` · GPS ${c.lat.toFixed(4)}, ${c.lng.toFixed(4)}` : ''}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label={`Status of ${c.id}`}
                    disabled={savingId === c.id}
                    value={c.status}
                    onChange={e => patchComplaint(c.id, { status: e.target.value })}
                    className="field !w-auto"
                  >
                    {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                  <button type="button" onClick={() => toggleDetails(c.id)} className="btn-light">
                    {isExpanded ? 'Hide details' : 'Details'}
                  </button>
                </div>
              </div>

              <p>{c.description}</p>

              {c.photos.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {c.photos.map((url, idx) => (
                    <a key={url} href={url} target="_blank" rel="noreferrer">
                      <img src={url} alt={`${c.category} ${idx + 1}`} className="h-24 w-24 rounded-xl border border-mist object-cover" />
                    </a>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-mist pt-3">
                <p className="text-sm text-ink/70">
                  {c.verifications[0]?.count ?? 0} community verifications · {c.comments[0]?.count ?? 0} comments
                  {c.team ? ` · Team: ${c.team}` : ''}
                </p>
                <form
                  onSubmit={e => { e.preventDefault(); patchComplaint(c.id, { team: teamValue }); }}
                  className="flex flex-wrap items-center gap-2"
                >
                  <input
                    aria-label={`Assign team for ${c.id}`}
                    value={teamValue}
                    onChange={e => setTeams(prev => ({ ...prev, [c.id]: e.target.value }))}
                    placeholder="Assign team (e.g. Ward 4 Crew)"
                    className="field !w-60 !py-2"
                  />
                  <button type="submit" disabled={savingId === c.id} className="btn-light">
                    Save team
                  </button>
                </form>
              </div>

              {isExpanded && (
                <div className="space-y-3 rounded-xl bg-paper p-4 text-sm">
                  {!detail ? (
                    <p>Loading details…</p>
                  ) : (
                    <>
                      <div>
                        <b>Community verifications:</b>{' '}
                        {detail.verifications.filter(v => v.kind === 'started').length} started,{' '}
                        {detail.verifications.filter(v => v.kind === 'completed').length} completed
                      </div>
                      <div>
                        <b>Activity log</b>
                        {detail.activity.length === 0 ? (
                          <p className="text-ink/70">No activity recorded.</p>
                        ) : (
                          <ul className="mt-1 space-y-1">
                            {detail.activity.map(a => (
                              <li key={a.id} className="text-ink/80">
                                {new Date(a.created_at).toLocaleString()} — {a.message}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                      <div>
                        <b>Comments ({detail.comments.length})</b>
                        {detail.comments.length === 0 ? (
                          <p className="text-ink/70">No comments yet.</p>
                        ) : (
                          <ul className="mt-1 space-y-1">
                            {detail.comments.map(cm => (
                              <li key={cm.id} className="text-ink/80">
                                <b>{cm.author}:</b> {cm.body}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>
        </>
      )}
    </Shell>
  );
}
