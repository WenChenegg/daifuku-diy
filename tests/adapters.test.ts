import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createAdapter } from '../lib/zfrontier/adapter';
import { createStore } from '../lib/zfrontier/store';

test('auto adapter tries anonymous then signs each page server-side', async () => {
  const originalFetch = global.fetch;
  const saved = { ...process.env };
  const calls: { url: string; body: string; headers: Headers }[] = [];
  try {
    process.env.ZF_ADAPTER = 'auto'; process.env.ZF_SIGNER_URL = 'https://signer.example.test/sign'; process.env.ZF_COOKIE = 'session=test-only';
    global.fetch = async (url, init) => {
      calls.push({ url: String(url), body: String(init?.body), headers: new Headers(init?.headers) });
      if (String(url).includes('signer.')) return Response.json({ t: 'dynamic-signature' });
      if (!new URLSearchParams(String(init?.body)).get('t')) return new Response('token mismatch');
      return Response.json({ data: { list: [], has_more: false } });
    };
    const adapter = createAdapter(); await adapter.fetchPage(1); await adapter.fetchPage(2);
    assert.equal(calls.length, 5); assert.equal(calls[0].headers.has('Cookie'), false);
    assert.equal(calls[2].headers.get('Cookie'), 'session=test-only');
    assert.equal(JSON.parse(calls[3].body).page, '2');
    assert.equal(new URLSearchParams(calls[4].body).get('t'), 'dynamic-signature');
  } finally { global.fetch = originalFetch; process.env = saved; }
});
test('anonymous failure without signer reports actionable code', async () => {
  const saved = { ...process.env }; const originalFetch = global.fetch;
  try {
    process.env.ZF_ADAPTER = 'auto'; delete process.env.ZF_SIGNER_URL;
    global.fetch = async () => new Response('token mismatch');
    await assert.rejects(createAdapter().fetchPage(1), /AUTH_ADAPTER_REQUIRED/);
  } finally { global.fetch = originalFetch; process.env = saved; }
});
test('file snapshots survive a new store instance and locks exclude overlap', async () => {
  const saved = { ...process.env }; const dir = await mkdtemp(path.join(os.tmpdir(), 'daifuku-test-'));
  try {
    delete process.env.VERCEL; process.env.ZF_STORE = 'file'; process.env.ZF_DATA_FILE = path.join(dir, 'snapshot.json');
    const a = createStore(); const unlock = await a.lock(); assert.ok(unlock);
    const b = createStore(); assert.equal(await b.lock(), null);
    const snapshot = { version: 1 as const, syncedAt: '2026-09-23', posts: [] };
    await a.write(snapshot); assert.deepEqual(await b.read(), snapshot);
    await unlock(); const release = await b.lock(); assert.ok(release); await release();
  } finally { process.env = saved; await rm(dir, { recursive: true, force: true }); }
});
test('Vercel never uses ephemeral file storage', () => {
  const saved = { ...process.env };
  try { process.env.VERCEL = '1'; process.env.ZF_STORE = 'file'; assert.throws(createStore, /DURABLE_STORE_REQUIRED/); }
  finally { process.env = saved; }
});
