import { toAuthUser } from '@/lib/auth';
import { db, fail } from '@/lib/supabase';

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const updates: {
    email?: string;
    password?: string;
    email_confirm?: boolean;
    user_metadata?: Record<string, unknown>;
  } = {};

  if (typeof body.email === 'string' && body.email.trim()) {
    const email = body.email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail('Valid email address is required');
    updates.email = email;
    updates.email_confirm = true;
  }
  if (typeof body.password === 'string' && body.password.length > 0) {
    if (body.password.length < 6) return fail('Password must be at least 6 characters');
    updates.password = body.password;
  }

  const client = db();
  const { data: existing, error: fetchErr } = await client.auth.admin.getUserById(id);
  if (fetchErr || !existing.user) return fail('User not found', 404);

  const prevMeta = existing.user.user_metadata ?? {};
  const nextMeta = { ...prevMeta };
  let metaChanged = false;
  if (typeof body.name === 'string') {
    nextMeta.name = body.name.trim() || existing.user.email?.split('@')[0] || 'User';
    metaChanged = true;
  }
  if (body.role === 'admin' || body.role === 'citizen') {
    nextMeta.role = body.role;
    metaChanged = true;
  }
  if (metaChanged) updates.user_metadata = nextMeta;

  if (!updates.email && !updates.password && !metaChanged) return fail('No changes provided');

  const { data, error } = await client.auth.admin.updateUserById(id, updates);
  if (error || !data.user) return fail(error?.message || 'Could not update user');

  return Response.json({
    ...toAuthUser(data.user),
    created_at: data.user.created_at,
    last_sign_in_at: data.user.last_sign_in_at ?? null,
  });
}

export async function DELETE(_: Request, { params }: Ctx) {
  const { id } = await params;
  const { error } = await db().auth.admin.deleteUser(id);
  if (error) return fail(error.message);
  return Response.json({ ok: true });
}
