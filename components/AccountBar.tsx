'use client';
import { useState } from 'react';
import { notifyAuthChange, send, useAuth } from '@/lib/client';

export default function AccountBar({ action }: { action?: React.ReactNode }) {
  const { user, ready, refresh } = useAuth();
  const [panel, setPanel] = useState<'closed' | 'login' | 'register'>('closed');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg('');
    try {
      const endpoint = panel === 'register' ? '/api/auth/register' : '/api/auth/login';
      const payload = panel === 'register' ? { name, email, password } : { email, password };
      const res = await send(endpoint, payload);
      setMsg(panel === 'register' ? `Account created and signed in as ${res.user.name}.` : `Signed in as ${res.user.name}.`);
      setPassword('');
      setPanel('closed');
      notifyAuthChange();
      refresh();
    } catch (err) {
      setMsg((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    setBusy(true);
    setMsg('');
    try {
      await send('/api/auth/logout', {});
      notifyAuthChange();
      refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-sm">
          {!ready ? (
            <span className="text-ink/70">Checking account…</span>
          ) : user ? (
            <span>
              Signed in as <b>{user.name}</b> <span className="text-ink/70">({user.email})</span>
            </span>
          ) : (
            <span className="text-ink/70">Posting as Guest — sign in or create an account with email to track your reports.</span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {action}
          <button
            type="button"
            onClick={() => { setPanel(panel === 'login' ? 'closed' : 'login'); setMsg(''); }}
            className={panel === 'login' ? 'btn py-2' : 'btn-light'}
          >
            {user ? 'Switch account' : 'Sign in'}
          </button>
          <button
            type="button"
            onClick={() => { setPanel(panel === 'register' ? 'closed' : 'register'); setMsg(''); }}
            className={panel === 'register' ? 'btn py-2' : 'btn-light'}
          >
            Create account
          </button>
          {user && (
            <button type="button" disabled={busy} onClick={signOut} className="btn-light text-clay">
              Sign out
            </button>
          )}
        </div>
      </div>

      {panel !== 'closed' && (
        <form onSubmit={submit} className="grid gap-3 border-t border-mist pt-3 md:grid-cols-3">
          {panel === 'register' && (
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Your name"
              className="field"
            />
          )}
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
            placeholder={panel === 'register' ? 'Password (min 6 chars)' : 'Password'}
            className="field"
          />
          <div className="flex items-center gap-2 md:col-span-3">
            <button type="submit" disabled={busy} className="btn py-2">
              {busy ? 'Please wait…' : panel === 'register' ? 'Create account & sign in' : 'Sign in'}
            </button>
            <button type="button" onClick={() => setPanel('closed')} className="btn-light">
              Cancel
            </button>
          </div>
        </form>
      )}

      {msg && <p role="status" className="text-sm font-medium text-olive">{msg}</p>}
    </section>
  );
}
