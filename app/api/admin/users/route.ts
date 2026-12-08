import { toAuthUser } from '@/lib/auth';
import { db, fail } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const { data, error } = await db().auth.admin.listUsers({ page: 1, perPage: 200 });
    if (error) return fail(error.message, 500);
    const users = data.users.map(u => ({
      ...toAuthUser(u),
      created_at: u.created_at,
      last_sign_in_at: u.last_sign_in_at ?? null,
    }));
    return Response.json(users, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    return fail((err as Error).message || 'Failed to load users', 500);
  }
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const role = body.role === 'admin' ? 'admin' : 'citizen';

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail('Valid email address is required');
  if (password.length < 6) return fail('Password must be at least 6 characters');

  const { data, error } = await db().auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { name: name || email.split('@')[0], role },
  });
  if (error || !data.user) return fail(error?.message || 'Could not create user');

  return Response.json(
    { ...toAuthUser(data.user), created_at: data.user.created_at, last_sign_in_at: data.user.last_sign_in_at ?? null },
    { status: 201 },
  );
}
