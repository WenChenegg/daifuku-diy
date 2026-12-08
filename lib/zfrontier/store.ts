import 'server-only';
import { mkdir, readFile, writeFile, rename, unlink, open } from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import type { ContentStore, Snapshot } from './types';

function parse(value: string): Snapshot {
  const s = JSON.parse(value);
  if (s.version !== 1 || !Array.isArray(s.posts)) throw new Error('INVALID_SNAPSHOT');
  return s;
}
function fileStore(): ContentStore {
  // Vercel's filesystem is ephemeral; never pretend local writes there are durable.
  if (process.env.VERCEL) throw new Error('DURABLE_STORE_REQUIRED');
  const file = path.resolve(process.env.ZF_DATA_FILE || '.data/zfrontier.json');
  return {
    async read() {
      try { return parse(await readFile(file, 'utf8')); }
      catch (e) { if ((e as NodeJS.ErrnoException).code === 'ENOENT') return null; throw e; }
    },
    async write(snapshot) {
      await mkdir(path.dirname(file), { recursive: true });
      const temp = `${file}.${randomUUID()}.tmp`;
      try { await writeFile(temp, JSON.stringify(snapshot, null, 2), { mode: 0o600 }); await rename(temp, file); }
      finally { await unlink(temp).catch(() => {}); }
    },
    async lock() {
      await mkdir(path.dirname(file), { recursive: true });
      try {
        const handle = await open(`${file}.lock`, 'wx', 0o600);
        await handle.writeFile(String(process.pid));
        return async () => { await handle.close(); await unlink(`${file}.lock`); };
      } catch (e) { if ((e as NodeJS.ErrnoException).code === 'EEXIST') return null; throw e; }
    },
  };
}

function redisStore(): ContentStore {
  const url = process.env.ZF_REDIS_REST_URL;
  const token = process.env.ZF_REDIS_REST_TOKEN;
  if (!url || !token || new URL(url).protocol !== 'https:') throw new Error('REDIS_NOT_CONFIGURED');
  const key = process.env.ZF_REDIS_KEY || 'daifuku:zfrontier:v1';
  const lockKey = `${key}:lock`;
  let owner: string | undefined;
  async function command(args: (string | number)[]) {
    const response = await fetch(url!, {
      method: 'POST', redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(5000),
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(args),
    });
    if (!response.ok) throw new Error('STORE_UNAVAILABLE');
    const body = await response.json();
    if (body.error) throw new Error('STORE_COMMAND_FAILED');
    return body.result;
  }
  return {
    async read() { const data = await command(['GET', key]); return data ? parse(data) : null; },
    async write(snapshot) {
      // Fenced write: an expired lock owner cannot overwrite a newer run.
      const result = await command(['EVAL', "if redis.call('get',KEYS[1]) == ARGV[1] then redis.call('set',KEYS[2],ARGV[2]); return 1 else return 0 end", 2, lockKey, key, owner ?? '', JSON.stringify(snapshot)]);
      if (result !== 1) throw new Error('LOCK_EXPIRED');
    },
    async lock() {
      owner = randomUUID();
      const result = await command(['SET', lockKey, owner, 'NX', 'EX', 300]);
      if (result !== 'OK') return null;
      const held = owner;
      return async () => { await command(['EVAL', "if redis.call('get',KEYS[1]) == ARGV[1] then return redis.call('del',KEYS[1]) else return 0 end", 1, lockKey, held]); };
    },
  };
}
export function createStore(): ContentStore {
  const mode = process.env.ZF_STORE || (process.env.VERCEL ? 'redis' : 'file');
  if (mode === 'redis') return redisStore();
  if (mode === 'file') return fileStore();
  throw new Error('INVALID_STORE');
}
