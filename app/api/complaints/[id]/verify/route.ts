import { db, fail } from '@/lib/supabase';
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { device_id, kind } = await req.json().catch(() => ({}));
  if (!device_id || !['started', 'completed'].includes(kind)) return fail('device_id and kind are required');
  // Community feedback never changes the official status.
  const { error } = await db().from('verifications')
    .upsert({ complaint_id: (await params).id, device_id, kind });
  return error ? fail(error.message) : Response.json({ ok: true });
}
