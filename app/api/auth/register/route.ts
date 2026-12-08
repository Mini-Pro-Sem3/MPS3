import { NextResponse } from 'next/server';
import { AUTH_COOKIE, cookieOptions, toAuthUser } from '@/lib/auth';
import { db, fail } from '@/lib/supabase';

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const name = typeof body.name === 'string' ? body.name.trim() : '';

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail('Valid email address is required');
    if (password.length < 6) return fail('Password must be at least 6 characters');

    const client = db();
    const existing = await client.auth.admin.listUsers({ page: 1, perPage: 1 });
    const isFirstUser = !existing.error && existing.data.users.length === 0;
    const role = isFirstUser ? 'admin' : 'citizen';

    const { data: created, error: createErr } = await client.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { name: name || email.split('@')[0], role },
    });
    if (createErr || !created.user) return fail(createErr?.message || 'Could not create account');

    const { data: signed, error: signErr } = await client.auth.signInWithPassword({ email, password });
    if (signErr || !signed.session) return fail(signErr?.message || 'Account created, please sign in');

    const res = NextResponse.json({ user: toAuthUser(created.user) }, { status: 201 });
    res.cookies.set(AUTH_COOKIE, signed.session.access_token, cookieOptions());
    return res;
  } catch (err) {
    return fail((err as Error).message || 'Registration failed', 500);
  }
}
