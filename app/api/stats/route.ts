import { db, fail, STATUSES } from '@/lib/supabase';
export const dynamic = 'force-dynamic';
export async function GET() {
  const counts = await Promise.all(STATUSES.map(s =>
    db().from('complaints').select('*', { count: 'exact', head: true }).eq('status', s)));
  const bad = counts.find(c => c.error);
  if (bad) return fail(bad.error!.message, 500);
  const by = Object.fromEntries(STATUSES.map((s, i) => [s, counts[i].count ?? 0]));
  const total = Object.values(by).reduce((a, b) => a + b, 0);
  return Response.json({ total, by, resolutionRate: total ? Math.round((by.Resolved / total) * 100) : 0 });
}
