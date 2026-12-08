import { createClient } from '@supabase/supabase-js';
export const db = () => {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variable');
  return createClient(url, key);
};
export const fail = (error: string, status = 400) => Response.json({ error }, { status });
export const STATUSES = ['Submitted', 'Assigned', 'In Progress', 'Resolved'];
