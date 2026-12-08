import { NextResponse } from 'next/server';
import { AUTH_COOKIE, cookieOptions, toAuthUser } from '@/lib/auth';
import { db, fail } from '@/lib/supabase';

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    if (!email || !password) return fail('Email and password are required');

    const { data, error } = await db().auth.signInWithPassword({ email, password });
    if (error || !data.session || !data.user) return fail(error?.message || 'Invalid email or password', 401);

    const res = NextResponse.json({ user: toAuthUser(data.user) });
    res.cookies.set(AUTH_COOKIE, data.session.access_token, cookieOptions());
    return res;
  } catch (err) {
    return fail((err as Error).message || 'Sign in failed', 500);
  }
}
