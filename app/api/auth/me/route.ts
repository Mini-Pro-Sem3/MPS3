import { getSessionUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const user = await getSessionUser();
    return Response.json({ user }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return Response.json({ user: null }, { headers: { 'Cache-Control': 'no-store' } });
  }
}
