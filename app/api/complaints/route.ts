import { getSessionUser, toAuthUser } from '@/lib/auth';
import { db, fail, STATUSES } from '@/lib/supabase';
export const dynamic = 'force-dynamic';

async function attachReporterNames<T extends { reporter_id?: string; reporter_name?: string | null }>(rows: T[]) {
  if (!rows.some(r => !r.reporter_name && r.reporter_id)) return rows;
  const map = new Map<string, string>();
  try {
    const { data } = await db().auth.admin.listUsers({ page: 1, perPage: 200 });
    for (const u of data?.users ?? []) {
      const authUser = toAuthUser(u);
      map.set(authUser.id, authUser.name);
    }
  } catch {
    // Fall back to existing reporter_name or guest label if user listing fails.
  }
  return rows.map(r => ({
    ...r,
    reporter_name: r.reporter_name || (r.reporter_id ? map.get(r.reporter_id) ?? `Guest (${r.reporter_id.slice(0, 6)})` : 'Community member'),
  }));
}

export async function GET(req: Request) {
  try {
    const p = new URL(req.url).searchParams;
    let q = db().from('complaints').select('*, verifications(count), comments(count)')
      .order('created_at', { ascending: false }).limit(100);
    const status = p.get('status'), reporter = p.get('reporter');
    if (status && STATUSES.includes(status)) q = q.eq('status', status);
    if (reporter) q = q.eq('reporter_id', reporter);
    const { data, error } = await q;
    if (error) return fail(error.message, 500);
    const enriched = await attachReporterNames(data ?? []);
    return Response.json(enriched, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    return fail((err as Error).message || 'Failed to load complaints', 500);
  }
}

export async function POST(req: Request) {
  try {
    const form = await req.formData().catch(() => null);
    if (!form) return fail('Send the report as form data');
    const sessionUser = await getSessionUser().catch(() => null);
    const text = (k: string) => String(form.get(k) ?? '').trim();
    const rawCategory = text('category');
    const customCategory = text('custom_category');
    const category = rawCategory === 'Other' && customCategory ? customCategory : rawCategory;
    const reporterName = text('reporter_name') || sessionUser?.name || '';
    const row = { category, description: text('description'), location: text('location'),
      ward: text('ward') || null, reporter_id: text('reporter_id') || sessionUser?.id || '',
      lat: text('lat') ? Number(text('lat')) : null, lng: text('lng') ? Number(text('lng')) : null };
    if (!row.category || !row.description || !row.location || !row.reporter_id)
      return fail('Category, description, location and reporter_id are required');
    const files = form.getAll('photos').filter((f): f is File => f instanceof File && (f.size > 0 || f.name !== ''));
    if (files.length > 4 || files.some(f => !['image/jpeg', 'image/png'].includes(f.type) || f.size > 8 * 1024 * 1024))
      return fail('Up to 4 JPG or PNG photos, 8 MB each');

    const client = db(), bucket = client.storage.from('photos'), photos: string[] = [];
    for (const f of files) {
      const path = `${crypto.randomUUID()}.${f.type === 'image/png' ? 'png' : 'jpg'}`;
      const body = Buffer.from(await f.arrayBuffer());
      const { error } = await bucket.upload(path, body, { contentType: f.type });
      if (error) return fail(error.message, 500);
      photos.push(bucket.getPublicUrl(path).data.publicUrl);
    }
    const payload = reporterName ? { ...row, reporter_name: reporterName, photos } : { ...row, photos };
    let { data, error } = await client.from('complaints').insert(payload).select().single();
    if (error && error.message.includes('reporter_name')) {
      ({ data, error } = await client.from('complaints').insert({ ...row, photos }).select().single());
    }
    if (error) return fail(error.message, 500);
    await client.from('activity').insert({ complaint_id: data.id, message: 'Report submitted' });
    return Response.json({ ...data, reporter_name: data.reporter_name ?? (reporterName || undefined) }, { status: 201 });
  } catch (err) {
    return fail((err as Error).message || 'Failed to submit report', 500);
  }
}
