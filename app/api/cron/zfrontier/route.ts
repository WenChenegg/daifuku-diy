import { bearer } from '@/lib/zfrontier/auth';
import { runSync } from '@/lib/zfrontier/run';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;
export async function GET(request: Request) {
  if (!bearer(request.headers.get('authorization'), process.env.CRON_SECRET)) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  return runSync();
}
