import { db, fail, STATUSES } from '@/lib/supabase';
export const dynamic = 'force-dynamic';
type Ctx = { params: Promise<{ id: string }> };

export async function GET(_: Request, { params }: Ctx) {
  const { data, error } = await db().from('complaints')
    .select('*, comments(*), activity(*), verifications(kind)').eq('id', (await params).id).single();
  return error ? fail('Complaint not found', 404) : Response.json(data, { headers: { 'Cache-Control': 'no-store' } });
}

export async function PATCH(req: Request, { params }: Ctx) {
  const { status, team } = await req.json().catch(() => ({}));
  if (status !== undefined && !STATUSES.includes(status)) return fail('Invalid status');
  const hasTeam = typeof team === 'string';
  const cleanTeam = hasTeam ? team.trim() || null : undefined;
  if (!status && !hasTeam) return fail('Provide status or team to update');
  const id = (await params).id, client = db();
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (status) patch.status = status;
  if (hasTeam) patch.team = cleanTeam;
  const { data, error } = await client.from('complaints')
    .update(patch)
    .eq('id', id).select().single();
  if (error) return fail('Complaint not found', 404);
  const notes: string[] = [];
  if (status) notes.push(`Status changed to ${status}`);
  if (hasTeam) notes.push(cleanTeam ? `Assigned to ${cleanTeam}` : 'Team assignment cleared');
  if (notes.length) await client.from('activity').insert({ complaint_id: id, message: notes.join(' · ') });
  return Response.json(data);
}
