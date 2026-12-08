import { zFrontierPostId, imageUrl } from './normalize';
import type { Post } from './types';

const authorId = '3436535';
const maxFeedSize = 5_000_000;
const maxPosts = 200;

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error('誌記來源的資料格式不正確');
  return value as Record<string, unknown>;
}

export function parsePagesFeed(raw: unknown): Post[] {
  const feed = record(raw);
  if (feed.version !== 1 || feed.authorId !== authorId ||
      !Array.isArray(feed.posts) || !feed.posts.length || feed.posts.length > maxPosts) {
    throw Error('誌記來源需提供 Daifuku DIY 的有效文章清單');
  }

  const seen = new Set<string>();
  return feed.posts.map(value => {
    const post = record(value);
    const id = zFrontierPostId(post.id);
    if (!id || seen.has(id)) throw Error('誌記來源含無效或重複的文章編號');
    seen.add(id);
    if (typeof post.title !== 'string' || !post.title.trim() || post.title.length > 500 ||
        typeof post.text !== 'string' || post.text.length > 100_000 ||
        (post.html !== undefined && (typeof post.html !== 'string' || post.html.length > 500_000)) ||
        (post.images !== undefined && (!Array.isArray(post.images) || post.images.length > 50))) {
      throw Error('誌記來源含無效的標題、內文或圖片');
    }
    const images = (post.images ?? []) as unknown[];
    const normalized = images.map(imageUrl);
    if (normalized.some(src => src === null) || (!post.text.trim() && !normalized.length)) {
      throw Error('誌記來源含無效的圖片或空白文章');
    }
    const createdAt = post.createdAt;
    if (typeof createdAt !== 'string' || !/^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:\d{2})$/.test(createdAt) ||
        !Number.isFinite(Date.parse(createdAt))) throw Error('誌記來源含無效的發文時間');
    const tags = Array.isArray(post.tags) ? post.tags.filter((tag): tag is string => typeof tag === 'string').slice(0, 30) : [];
    return {
      id, title: post.title.trim(), text: post.text, html: post.html as string | undefined,
      images: [...new Set(normalized.flatMap(src => src ? [src] : []))],
      createdAt: new Date(createdAt).toISOString(), url: 'https://www.zfrontier.com/app/flow/' + id,
      tags, provenance: 'api',
    };
  });
}

export async function fetchPagesFeed(endpoint: string, token?: string): Promise<Post[]> {
  const url = URL.parse(endpoint);
  if (!url || url.protocol !== 'https:' || url.username || url.password) throw Error('誌記來源網址需使用 HTTPS');
  let response: Response;
  try {
    response = await fetch(url, {
      redirect: 'error', signal: AbortSignal.timeout(20_000),
      headers: { Accept: 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    });
  } catch {
    throw Error('無法連線至設定的誌記來源');
  }
  if (!response.ok) throw Error('誌記來源回傳 HTTP ' + response.status);
  if (!response.body) throw Error('誌記來源沒有內容');
  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let size = 0;
  let body = '';
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      size += chunk.value.byteLength;
      if (size > maxFeedSize) throw Error('誌記來源資料超過 5 MB');
      body += decoder.decode(chunk.value, { stream: true });
    }
    body += decoder.decode();
  } finally {
    await reader.cancel().catch(() => {});
  }
  let raw: unknown;
  try { raw = JSON.parse(body); } catch { throw Error('誌記來源未回傳有效 JSON'); }
  return parsePagesFeed(raw);
}
