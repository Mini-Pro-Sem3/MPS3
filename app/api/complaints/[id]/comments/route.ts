import { getSessionUser } from '@/lib/auth';
import { db, fail } from '@/lib/supabase';
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { body } = await req.json().catch(() => ({}));
  if (typeof body !== 'string' || !body.trim() || body.length > 500) return fail('Comment must be 1-500 characters');
  const user = await getSessionUser();
  const { data, error } = await db().from('comments')
    .insert({ complaint_id: (await params).id, author: user ? user.name : 'Community member', body: body.trim() })
    .select().single();
  return error ? fail(error.message) : Response.json(data, { status: 201 });
}
