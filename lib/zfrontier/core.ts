import type { ContentStore, SourceAdapter } from './types';
import { mergePosts } from './normalize';

export async function synchronize(source: SourceAdapter, store: ContentStore, maxPages = 10) {
  const excluded = new Set(['XMBdyA8Xb67A']);
  const unlock = await store.lock();
  if (!unlock) throw new Error('SYNC_BUSY');
  try {
    const previous = await store.read();
    let incoming: Awaited<ReturnType<SourceAdapter['fetchPage']>>['posts'] = [];
    const seen = new Set<string>();
    let complete = false;
    let pages = 0;
    for (let page = 1; page <= maxPages; page++) {
      const result = await source.fetchPage(page);
      pages = page;
      if (!result.posts.length) {
        if (result.hasMore === true) throw new Error('INVALID_PAGINATION');
        complete = true; break;
      }
      const fresh = result.posts.filter(p => !seen.has(p.id));
      if (!fresh.length) throw new Error('REPEATED_PAGE');
      result.posts.forEach(p => seen.add(p.id));
      incoming = mergePosts(incoming, result.posts.filter(post => !excluded.has(post.id)));
      if (result.hasMore === false) { complete = true; break; }
    }
    // No partial writes: page limit, invalid JSON, or mid-run failure keeps the last good snapshot.
    if (!complete) throw new Error('PAGE_LIMIT_REACHED');
    if (!incoming.length) throw new Error('EMPTY_SOURCE');
    const posts = mergePosts((previous?.posts ?? []).filter(post => !excluded.has(post.id)), incoming);
    const syncedAt = new Date().toISOString();
    await store.write({ version: 1, syncedAt, posts });
    return { ok: true, fetched: incoming.length, total: posts.length, pages, syncedAt };
  } finally { await unlock(); }
}
