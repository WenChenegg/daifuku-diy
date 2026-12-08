import type { Page, Post } from './types';

const record = (v: unknown): Record<string, unknown> => v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, unknown> : {};
const str = (v: unknown) => typeof v === 'string' ? v : '';
export function zFrontierPostId(value: unknown): string | null {
  return typeof value === 'string' && /^[a-zA-Z0-9_-]{4,100}$/.test(value) ? value : null;
}
export function imageUrl(value: unknown): string | null {
  const raw = str(value) || str(record(value).url);
  try {
    const url = new URL(raw.startsWith('//') ? `https:${raw}` : raw.startsWith('img.zfrontier.com/') ? `https://${raw}` : raw);
    return url.protocol === 'https:' && url.hostname === 'img.zfrontier.com' && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}
function date(value: unknown): string | null {
  if (value === undefined || value === null || value === '') return null;
  const n = typeof value === 'number' ? value : typeof value === 'string' && /^\d{10,13}$/.test(value) ? Number(value) : null;
  const d = n !== null ? new Date(n < 1e12 ? n * 1000 : n) : new Date(str(value).replace(' ', 'T'));
  return Number.isFinite(d.getTime()) ? d.toISOString() : null;
}
export function normalizeResponse(raw: unknown): Page {
  const root = record(raw);
  if (root.code !== undefined && ![0, 200, '0', '200'].includes(root.code as number)) throw new Error('SOURCE_REJECTED');
  if (root.success === false) throw new Error('SOURCE_REJECTED');
  const data = root.data;
  const d = record(data);
  const list = Array.isArray(data) ? data : d.list ?? d.flows ?? d.items ?? root.list;
  if (!Array.isArray(list)) throw new Error('UNKNOWN_RESPONSE_SHAPE');
  if (list.length > 1000) throw new Error('PAGE_TOO_LARGE');
  const posts: Post[] = list.map((item) => {
    const p = record(item);
    const owner = record(p.user).uid ?? p.uid;
    if (owner !== undefined && String(owner) !== '3436535') throw new Error('WRONG_AUTHOR');
    const id = zFrontierPostId(p.hash_id);
    const title = str(p.title).trim();
    if (!id || !title) throw new Error('INVALID_POST');
    const imageValues = [...(Array.isArray(p.imgs) ? p.imgs : []), p.masonry_cover];
    return {
      id, title: title.slice(0, 500), text: str(p.text).slice(0, 100000),
      images: [...new Set(imageValues.map(imageUrl).filter((v): v is string => !!v))].slice(0, 50),
      createdAt: date(p.created_at), url: `https://www.zfrontier.com/app/flow/${id}`,
      tags: (Array.isArray(p.tags) ? p.tags : []).map(t => str(t) || str(record(t).name)).filter(Boolean).slice(0, 30),
      provenance: 'api',
    };
  });
  const more = d.has_more ?? root.has_more;
  return { posts, hasMore: typeof more === 'boolean' ? more : more === 0 ? false : more === 1 ? true : undefined };
}

export function mergePosts(previous: Post[], incoming: Post[]): Post[] {
  const posts = new Map(previous.map(p => [p.id, p]));
  incoming.forEach(p => posts.set(p.id, p));
  return [...posts.values()].sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? '') || a.id.localeCompare(b.id));
}
