import { cookies } from 'next/headers';
import { db } from './supabase';

export const AUTH_COOKIE = 'cc-token';

export type AuthUser = {
  id: string;
  email: string;
  name: string;
  role: 'citizen' | 'admin';
};

export function toAuthUser(u: { id: string; email?: string | null; user_metadata?: Record<string, unknown> }): AuthUser {
  const meta = u.user_metadata ?? {};
  const role = meta.role === 'admin' ? 'admin' : 'citizen';
  const name = typeof meta.name === 'string' && meta.name.trim() ? meta.name.trim() : (u.email ?? 'User');
  return { id: u.id, email: u.email ?? '', name, role };
}

export async function getSessionUser(): Promise<AuthUser | null> {
  const token = (await cookies()).get(AUTH_COOKIE)?.value;
  if (!token) return null;
  const { data, error } = await db().auth.getUser(token);
  if (error || !data.user) return null;
  return toAuthUser(data.user);
}

export function cookieOptions(maxAge = 60 * 60 * 24 * 7) {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    path: '/',
    maxAge,
    ...(process.env.VERCEL === '1' || process.env.HTTPS === 'true' ? { secure: true } : {}),
  };
}
