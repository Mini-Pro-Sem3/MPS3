'use client';
import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Shell from '@/components/Shell';
import { notifyAuthChange, send, useAuth } from '@/lib/client';

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { user, refresh } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>(params.get('mode') === 'register' ? 'register' : 'login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    setMode(params.get('mode') === 'register' ? 'register' : 'login');
  }, [params]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg('');
    try {
      if (mode === 'register') {
        const res = await send('/api/auth/register', { name, email, password });
        setMsg(`Account created and signed in as ${res.user.email} (${res.user.role}).`);
      } else {
        const res = await send('/api/auth/login', { email, password });
        setMsg(`Signed in as ${res.user.email}.`);
      }
      setPassword('');
      notifyAuthChange();
      refresh();
      router.refresh();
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
      setMsg('Signed out.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {user && (
        <div className="card flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm text-ink/70">Currently signed in as</p>
            <b>{user.name}</b> <span className="text-sm text-ink/70">({user.email} · {user.role})</span>
          </div>
          <button type="button" onClick={signOut} disabled={busy} className="btn-light">Sign out</button>
        </div>
      )}

      <div className="card max-w-lg space-y-4">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => { setMode('login'); setMsg(''); }}
            className={mode === 'login' ? 'btn py-2' : 'btn-light'}
          >
            Sign in / Switch user
          </button>
          <button
            type="button"
            onClick={() => { setMode('register'); setMsg(''); }}
            className={mode === 'register' ? 'btn py-2' : 'btn-light'}
          >
            Create account
          </button>
        </div>

        <form onSubmit={submit} className="space-y-4">
          {mode === 'register' && (
            <label className="block">
              Full name (optional)
              <input
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Your name"
                className="field mt-1"
              />
            </label>
          )}

          <label className="block">
            Email address
            <input
              type="email"
              required
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="field mt-1"
            />
          </label>

          <label className="block">
            Password
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder={mode === 'register' ? 'At least 6 characters' : 'Enter password'}
              className="field mt-1"
            />
          </label>

          <button type="submit" disabled={busy} className="btn">
            {busy ? 'Please wait…' : mode === 'register' ? 'Create account with email' : 'Sign in'}
          </button>
        </form>

        {msg && <p role="status" className="text-sm font-medium text-olive">{msg}</p>}
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Shell title="Account & login">
      <Suspense fallback={<p className="card">Loading…</p>}>
        <LoginForm />
      </Suspense>
    </Shell>
  );
}
