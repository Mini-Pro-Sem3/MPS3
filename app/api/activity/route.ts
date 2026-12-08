import { db, fail } from '@/lib/supabase';
export const dynamic = 'force-dynamic';
export async function GET(req: Request) {
  try {
    const reporter = new URL(req.url).searchParams.get('reporter');
    if (!reporter) return fail('reporter is required');
    const { data, error } = await db().from('activity').select('*, complaints!inner(location, reporter_id)')
      .eq('complaints.reporter_id', reporter).order('created_at', { ascending: false }).limit(10);
    return error
      ? fail(error.message, 500)
      : Response.json(data, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    return fail((err as Error).message || 'Failed to load activity', 500);
  }
}
