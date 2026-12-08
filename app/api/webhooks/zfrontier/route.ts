import { webhookValid } from '@/lib/zfrontier/auth';
import { runSync } from '@/lib/zfrontier/run';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;
export async function POST(request: Request) {
  // Bounded stream prevents a chunked request from bypassing a Content-Length check.
  const reader = request.body?.getReader();
  const chunks: Uint8Array[] = []; let size = 0;
  if (reader) {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 16384) { await reader.cancel(); return new Response('Payload too large', { status: 413 }); }
      chunks.push(value);
    }
  }
  const body = Buffer.concat(chunks).toString('utf8');
  if (!webhookValid(body, request.headers.get('x-zf-timestamp'), request.headers.get('x-zf-signature'), process.env.ZF_WEBHOOK_SECRET)) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  // This is a pull trigger, not an endpoint accepting arbitrary content from callers.
  return runSync();
}
