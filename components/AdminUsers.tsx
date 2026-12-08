'use client';
import { useState } from 'react';
import { AuthUser, send, useData } from '@/lib/client';

type ManagedUser = AuthUser & {
  created_at?: string;
  last_sign_in_at?: string | null;
};

type Draft = {
  email: string;
  name: string;
  role: 'citizen' | 'admin';
  password: string;
};

export default function AdminUsers() {
  const { data: users, error, load } = useData<ManagedUser[]>(() => '/api/admin/users');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'citizen' | 'admin'>('citizen');
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [busyId, setBusyId] = useState('');
  const [msg, setMsg] = useState('');

  async function createUser(e: React.FormEvent) {
    e.preventDefault();
    setBusyId('create');
    setMsg('');
    try {
      const created = await send('/api/admin/users', { name, email, password, role });
      setMsg(`Created login for ${created.email} (${created.role}).`);
      setName('');
      setEmail('');
      setPassword('');
      setRole('citizen');
      load();
    } catch (err) {
      setMsg((err as Error).message);
    } finally {
      setBusyId('');
    }
  }

  function getDraft(u: ManagedUser): Draft {
    return drafts[u.id] ?? { email: u.email, name: u.name, role: u.role, password: '' };
  }

  function setDraft(u: ManagedUser, patch: Partial<Draft>) {
    setDrafts(prev => ({ ...prev, [u.id]: { ...getDraft(u), ...patch } }));
  }

  async function saveUser(u: ManagedUser) {
    const d = getDraft(u);
    setBusyId(u.id);
    setMsg('');
    try {
      await send(`/api/admin/users/${u.id}`, {
        email: d.email,
        name: d.name,
        role: d.role,
        ...(d.password ? { password: d.password } : {}),
      }, 'PATCH');
      setDrafts(prev => {
        const next = { ...prev };
        delete next[u.id];
        return next;
      });
      setMsg(`Updated login for ${d.email}.`);
      load();
    } catch (err) {
      setMsg((err as Error).message);
    } finally {
      setBusyId('');
    }
  }

  async function removeUser(u: ManagedUser) {
    if (!window.confirm(`Delete account ${u.email}?`)) return;
    setBusyId(u.id);
    setMsg('');
    try {
      await send(`/api/admin/users/${u.id}`, {}, 'DELETE');
      setMsg(`Deleted ${u.email}.`);
      load();
    } catch (err) {
      setMsg((err as Error).message);
    } finally {
      setBusyId('');
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={createUser} className="card space-y-4">
        <h2 className="font-display text-xl">Create user account with email</h2>
        <div className="grid gap-3 md:grid-cols-2">
          <input
            type="text"
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="Full name (optional)"
            className="field"
          />
          <input
            type="email"
            required
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="Email address"
            className="field"
          />
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="Password (min 6 characters)"
            className="field"
          />
          <select
            aria-label="New account role"
            value={role}
            onChange={e => setRole(e.target.value as 'citizen' | 'admin')}
            className="field"
          >
            <option value="citizen">Citizen</option>
            <option value="admin">Admin</option>
          </select>
        </div>
        <button type="submit" disabled={busyId === 'create'} className="btn">
          {busyId === 'create' ? 'Creating…' : 'Create account'}
        </button>
      </form>

      {(error || msg) && <p role="status" className="text-sm font-medium text-olive">{error || msg}</p>}

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl">Registered user logins ({users?.length ?? 0})</h2>
          <button type="button" onClick={load} className="btn-light">Refresh</button>
        </div>

        {!users && !error && <p className="card">Loading user logins…</p>}
        {users && users.length === 0 && <p className="card">No email accounts created yet.</p>}

        {users?.map(u => {
          const d = getDraft(u);
          return (
            <div key={u.id} className="card space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <b>{u.name}</b> <span className="text-sm text-ink/70">({u.email})</span>
                </div>
                <span className="rounded-full bg-mist px-3 py-1 text-xs font-bold uppercase text-olive">{u.role}</span>
              </div>

              <div className="grid gap-3 md:grid-cols-4">
                <input
                  aria-label={`Name for ${u.email}`}
                  value={d.name}
                  onChange={e => setDraft(u, { name: e.target.value })}
                  placeholder="Name"
                  className="field"
                />
                <input
                  aria-label={`Email for ${u.email}`}
                  type="email"
                  value={d.email}
                  onChange={e => setDraft(u, { email: e.target.value })}
                  placeholder="Email"
                  className="field"
                />
                <input
                  aria-label={`New password for ${u.email}`}
                  type="password"
                  minLength={6}
                  value={d.password}
                  onChange={e => setDraft(u, { password: e.target.value })}
                  placeholder="New password (optional)"
                  className="field"
                />
                <select
                  aria-label={`Role for ${u.email}`}
                  value={d.role}
                  onChange={e => setDraft(u, { role: e.target.value as 'citizen' | 'admin' })}
                  className="field"
                >
                  <option value="citizen">Citizen</option>
                  <option value="admin">Admin</option>
                </select>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink/60">
                <span>
                  {u.last_sign_in_at ? `Last login ${new Date(u.last_sign_in_at).toLocaleString()}` : 'Never signed in'}
                </span>
                <div className="flex gap-2">
                  <button type="button" disabled={busyId === u.id} onClick={() => saveUser(u)} className="btn-light">
                    Save login changes
                  </button>
                  <button type="button" disabled={busyId === u.id} onClick={() => removeUser(u)} className="btn-light text-clay">
                    Delete
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}
