import 'server-only';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {readTrash} from './trash';
import seed from '@/data/seed.json';
import type { Snapshot } from './zfrontier/types';
import { createStore } from './zfrontier/store';
import { mergePosts } from './zfrontier/normalize';

async function getRawContent(): Promise<Snapshot> {
  const excluded = new Set(['XMBdyA8Xb67A']);
  let content = seed as Snapshot;
  try {
    const saved = await createStore().read();
    if (saved?.posts.length) content = { ...saved, posts: mergePosts(content.posts, saved.posts) };
  } catch { console.warn('[content] Saved content unavailable; serving bundled seed.'); }
  try {
    const published: Snapshot = JSON.parse(await readFile(path.resolve('pages-content/journal.json'), 'utf8'));
    if (published.version !== 1 || !Array.isArray(published.posts)) throw Error('Invalid Pages journal');
    const newer = (published.syncedAt ?? '') >= (content.syncedAt ?? '');
    content = {
      version: 1,
      syncedAt: newer ? published.syncedAt : content.syncedAt,
      posts: newer ? mergePosts(content.posts, published.posts) : mergePosts(published.posts, content.posts),
    };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') console.warn('[content] Pages journal unavailable.');
  }
  return { ...content, posts: content.posts.filter(post => !excluded.has(post.id)) };
}

export async function getContent(includeTrash=false):Promise<Snapshot>{const content=await getRawContent();if(includeTrash)return content;const trash=await readTrash();return {...content,posts:content.posts.filter(p=>!trash['journal:'+p.id])}}
