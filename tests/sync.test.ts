import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { normalizeResponse, imageUrl, mergePosts } from '../lib/zfrontier/normalize';
import { synchronize } from '../lib/zfrontier/core';
import { bearer, webhookValid } from '../lib/zfrontier/auth';
import type { Snapshot, ContentStore, Post } from '../lib/zfrontier/types';

const raw = { hash_id: 'testPostA', title: 'Test title', text: '<script>alert(1)</script>', imgs: ['https://img.zfrontier.com/post/a.jpg', 'javascript:alert(1)'], created_at: 1700000000, user: { uid: 3436535 } };
const post = (id: string): Post => ({ id, title: id, text: '', images: [], createdAt: '2026-01-01', url: 'https://www.zfrontier.com/app/flow/' + id, tags: [], provenance: 'api' });
function memory(initial: Snapshot | null = null) {
  let saved = initial; let locked = false; let writes = 0;
  const store: ContentStore = { async read() { return saved; }, async write(s) { saved = s; writes++; }, async lock() { if (locked) return null; locked = true; return async () => { locked = false; }; } };
  return { store, saved: () => saved, locked: () => locked, writes: () => writes };
}
test('normalizes envelope, author, image allowlist and Unix date', () => {
  const page = normalizeResponse({ code: 200, data: { list: [raw], has_more: 0 } });
  assert.equal(page.hasMore, false); assert.equal(page.posts[0].images.length, 1);
  assert.equal(page.posts[0].createdAt, '2023-11-14T22:13:20.000Z');
  assert.equal(page.posts[0].text, raw.text); // Rendered as React text, never injected as HTML.
});
test('supports list and array envelopes, and missing dates', () => {
  assert.equal(normalizeResponse({ data: [{ ...raw, created_at: undefined }] }).posts[0].createdAt, null);
  assert.equal(normalizeResponse({ list: [raw] }).posts.length, 1);
});
test('fails closed on errors, schema changes, invalid IDs, wrong owner', () => {
  for (const value of [{ code: 401 }, { data: { unknown: [] } }, { data: [{ ...raw, hash_id: '../../x' }] }, { data: [{ ...raw, user: { uid: 1 } }] }]) assert.throws(() => normalizeResponse(value));
});
test('image URLs reject spoofed domains and non-HTTPS', () => {
  for (const value of ['https://img.zfrontier.com.evil.test/x', 'http://img.zfrontier.com/x', 'data:image/png;base64,a', 'https://user:secret@img.zfrontier.com/x']) assert.equal(imageUrl(value), null);
  assert.equal(imageUrl('//img.zfrontier.com/post/x'), 'https://img.zfrontier.com/post/x');
});
test('merge is idempotent, updates edits and preserves old posts', () => {
  const result = mergePosts([post('old'), post('same')], [{ ...post('same'), title: 'edited' }, post('new')]);
  assert.equal(result.length, 3); assert.equal(result.find(p => p.id === 'same')?.title, 'edited');
  assert.deepEqual(mergePosts(result, result), result);
});
test('sync paginates, deduplicates overlaps and commits once', async () => {
  const m = memory();
  const result = await synchronize({ async fetchPage(page) { return page === 1 ? { posts: [post('one'), post('two')] } : { posts: [post('two'), post('three')], hasMore: false }; } }, m.store);
  assert.equal(result.total, 3); assert.equal(result.pages, 2); assert.equal(m.writes(), 1); assert.equal(m.locked(), false);
});
test('mid-pagination failures preserve the last good snapshot', async () => {
  const initial: Snapshot = { version: 1, syncedAt: 'old', posts: [post('old')] }; const m = memory(initial);
  await assert.rejects(synchronize({ async fetchPage(page) { if (page === 2) throw new Error('offline'); return { posts: [post('new')] }; } }, m.store));
  assert.deepEqual(m.saved(), initial); assert.equal(m.writes(), 0); assert.equal(m.locked(), false);
});
test('repeated pages and page limits do not commit partial content', async () => {
  const m = memory();
  await assert.rejects(synchronize({ async fetchPage() { return { posts: [post('one')] }; } }, m.store), /REPEATED_PAGE/);
  await assert.rejects(synchronize({ async fetchPage(n) { return { posts: [post('post' + n)] }; } }, m.store, 2), /PAGE_LIMIT/);
  assert.equal(m.writes(), 0);
});
test('empty upstream cannot wipe content and lock releases', async () => {
  const m = memory();
  await assert.rejects(synchronize({ async fetchPage() { return { posts: [], hasMore: false }; } }, m.store), /EMPTY_SOURCE/);
  assert.equal(m.writes(), 0); assert.equal(m.locked(), false);
});
test('concurrent run is rejected before any source fetch', async () => {
  const m = memory(); const unlock = await m.store.lock();
  await assert.rejects(synchronize({ async fetchPage() { assert.fail('should not fetch'); } }, m.store), /SYNC_BUSY/);
  await unlock!();
});
test('missing or incorrect cron secret never authorizes', () => {
  assert.equal(bearer('Bearer undefined', undefined), false);
  assert.equal(bearer(null, 'a'.repeat(32)), false);
  assert.equal(bearer('Bearer short', 'short'), false);
  assert.equal(bearer('Bearer ' + 'a'.repeat(32), 'a'.repeat(32)), true);
});
test('webhook validates exact body, signature and timestamp window', () => {
  const secret = 'test-only-secret-32-characters-long'; const body = '{"event":"sync"}'; const ts = '1700000000';
  const sig = 'sha256=' + createHmac('sha256', secret).update(ts + '.' + body).digest('hex');
  assert.equal(webhookValid(body, ts, sig, secret, Number(ts) * 1000), true);
  assert.equal(webhookValid(body + ' ', ts, sig, secret, Number(ts) * 1000), false);
  assert.equal(webhookValid(body, ts, sig, secret, Number(ts) * 1000 + 301000), false);
  assert.equal(webhookValid(body, ts, sig, undefined), false);
});
