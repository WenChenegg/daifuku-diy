import 'server-only';
import { createAdapter } from './adapter';
import { createStore } from './store';
import { synchronize } from './core';

export async function runSync() {
  if (process.env.ZF_SYNC_ENABLED !== 'true') return Response.json({ ok: false, error: 'SYNC_DISABLED' }, { status: 503 });
  try {
    const maxPages = Number(process.env.ZF_MAX_PAGES || 10);
    if (!Number.isInteger(maxPages) || maxPages < 1 || maxPages > 50) throw new Error('INVALID_PAGE_LIMIT');
    const result = await synchronize(createAdapter(), createStore(), maxPages);
    return Response.json(result, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    // Only known codes leave the server. Never return upstream responses, cookies, or signatures.
    const safe = new Set(['SYNC_BUSY', 'AUTH_ADAPTER_REQUIRED', 'PAGE_LIMIT_REACHED', 'EMPTY_SOURCE', 'REPEATED_PAGE', 'SIGNER_NOT_CONFIGURED', 'REDIS_NOT_CONFIGURED', 'DURABLE_STORE_REQUIRED']);
    const code = e instanceof Error && safe.has(e.message) ? e.message : 'SYNC_FAILED';
    console.warn(`[sync] ${code}`, e instanceof Error ? e.message : e);
    return Response.json({ ok: false, error: code }, { status: code === 'SYNC_BUSY' ? 409 : 502 });
  }
}
