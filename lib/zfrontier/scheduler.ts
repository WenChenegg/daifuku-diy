import 'server-only';
import { runSync } from './run';
const state = globalThis as typeof globalThis & { daifukuSyncStarted?: boolean };
export function startLocalSync() {
  if (state.daifukuSyncStarted || process.env.ZF_SYNC_ENABLED !== 'true') return;
  state.daifukuSyncStarted = true;
  const minutes = Number(process.env.ZF_SYNC_INTERVAL_MINUTES || 30);
  const interval = (Number.isFinite(minutes) ? Math.max(5, minutes) : 30) * 60000;
  async function tick() {
    try {
      const response = await runSync();
      const result = await response.json();
      console.log('[zf-auto-sync]', result.ok ? `Saved ${result.total} posts at ${result.syncedAt}` : result.error);
    } catch { console.warn('[zf-auto-sync] Sync failed; previous content preserved.'); }
    finally { setTimeout(tick, interval).unref(); }
  }
  setTimeout(tick, 1500).unref();
}
