'use client';
import { useCallback, useEffect, useState } from 'react';
export function deviceId() {
  let id = localStorage.getItem('cc-id');
  if (!id) localStorage.setItem('cc-id', (id = crypto.randomUUID()));
  return id;
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function api<T = any>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { cache: 'no-store', ...init });
  const text = await res.text();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let data: any = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      if (!res.ok) throw new Error(`${res.status} ${res.statusText || 'Error'}: ${text.slice(0, 140)}`);
      throw new Error('Server returned a non-JSON response');
    }
  }
  if (!res.ok) {
    const msg = typeof data?.error === 'string' ? data.error : `${res.status} ${res.statusText || 'Request failed'}`;
    throw new Error(msg);
  }
  if (data === null) throw new Error(`Empty response from server (${res.status})`);
  return data as T;
}
export const send = (url: string, body: object, method = 'POST') =>
  api(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
export type AuthUser = {
  id: string;
  email: string;
  name: string;
  role: 'citizen' | 'admin';
};

export function notifyAuthChange() {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('cc-auth-change'));
}

export function useAuth() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [ready, setReady] = useState(false);
  const refresh = useCallback(() => {
    api('/api/auth/me')
      .then((d: { user: AuthUser | null }) => setUser(d.user))
      .catch(() => setUser(null))
      .finally(() => setReady(true));
  }, []);
  useEffect(() => {
    refresh();
    window.addEventListener('cc-auth-change', refresh);
    return () => window.removeEventListener('cc-auth-change', refresh);
  }, [refresh]);
  return { user, ready, refresh };
}

export function useData<T>(url: () => string | null, key?: string) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState('');
  const target = url();

  const load = useCallback(() => {
    if (!target) return;
    setError('');
    api(target).then(setData).catch(e => setError(e.message));
  }, [target, key]);

  useEffect(() => {
    if (!target) return;
    let active = true;
    setError('');
    api(target)
      .then(d => { if (active) setData(d); })
      .catch(e => { if (active) setError(e.message); });

    const onVisible = () => {
      if (document.visibilityState === 'visible') load();
    };
    window.addEventListener('focus', load);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      active = false;
      window.removeEventListener('focus', load);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [target, key, load]);

  return { data, error, load };
}
export type Complaint = {
  id: string;
  category: string;
  description: string;
  location: string;
  ward?: string | null;
  team?: string | null;
  reporter_id?: string;
  reporter_name?: string | null;
  status: string;
  lat: number | null;
  lng: number | null;
  photos: string[];
  created_at?: string;
  updated_at?: string;
  verifications: { count: number }[];
  comments: { count: number }[];
};
export type ComplaintDetail = Omit<Complaint, 'verifications' | 'comments'> & {
  verifications: { kind: string }[];
  comments: { id: number; author: string; body: string; created_at: string }[];
  activity: { id: number; message: string; created_at: string }[];
};
