import 'server-only';
import { existsSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { imageUrl, mergePosts } from './normalize';
import type { Post } from './types';

export type PublicArticle = {
  html?:string; id: string; title: string; author: string; text: string; images: string[];
  published: string; tags: string[]; recent: string[];
};
const EXCLUDED_IDS = new Set(['XMBdyA8Xb67A']);
export function publicPost(raw: PublicArticle): Post {
  if (!/^[a-zA-Z0-9_-]{4,100}$/.test(raw.id) || !raw.title.trim()) throw new Error('INVALID_POST');
  if (raw.author.trim() !== 'by Daifuku diy') throw new Error('WRONG_AUTHOR');
  if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(raw.published)) throw new Error('SOURCE_LAYOUT_CHANGED');
  const published = new Date(raw.published.replace(' ', 'T') + '+08:00');
  if (!Number.isFinite(published.getTime())) throw new Error('SOURCE_LAYOUT_CHANGED');
  if (!raw.text.trim() && !raw.images.length) throw new Error('EMPTY_ARTICLE');
  return { html:raw.html?.slice(0,500000),id: raw.id, title: raw.title.trim().slice(0,500), text: raw.text.trim().slice(0,100000),
    images: [...new Set(raw.images.map(imageUrl).filter((v): v is string => !!v))].slice(0,50),
    createdAt: published.toISOString(), url: 'https://www.zfrontier.com/app/flow/' + raw.id,
    tags: raw.tags.slice(0,30), provenance: 'public-page' };
}

// Uses public rendered articles and their author-specific recent shares only.
// No login cookies, private profiles, reconstructed signatures or recommended authors.
export async function fetchPublicPosts(options?: { anchors: string[]; knownIds: string[] }): Promise<Post[]> {
  if (process.env.VERCEL) throw new Error('BROWSER_REQUIRES_LOCAL_SERVER');
  const executablePath = [process.env.ZF_BROWSER_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    chromium.executablePath(), '/usr/bin/chromium', '/usr/bin/google-chrome',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].find((p): p is string => !!p && existsSync(p));
  if (!executablePath) throw new Error('BROWSER_NOT_FOUND');
  const browser = await chromium.launch({ executablePath, headless: true });
  const timeout = setTimeout(() => { void browser.close(); }, 120000);
  try {
    // Identify this public feed client with its own user agent.
    const page = await browser.newPage({ locale: 'zh-CN', userAgent: 'DaifukuDIY-Journal/1.0' });
    page.setDefaultTimeout(20000);
    // Keep the full author history as crawl anchors so older works continue
    // to refresh even when they are no longer listed in the public feed.
    const pending = options ? [...options.anchors] : [
      'XMBdyA8Xb67A', '5ZVLXxPpA9qj', 'dGPdmWqnv9W8', 'mPg6Xn0YvAnb',
      'qzmwBAkyE9kQ', 'yPQ6gdWEPoEr', '0yxd5xG5Kzr6', 'r5w7kG3Lax5V',
      'Yxar86Xz9Mpr', 'ngXmZr85yPwG', 'w6Z8MdzBrq7b', 'REjgka3NPZVM',
      'XpqmJEGbQZrv', 'MvQxRXW6pQrY', 'bW3BRE13G01B', 'nZjkWPL7GOmr',
      'xMBnYmajzpEO', 'AJrJ1L5BGLro', 'nl7RMA7aWWxp', '6WP3mkmrNNR0',
      '9QKEEOY8LRa8', 'zya7lZ0BjorA', 'JnaqVLZZGr0w', '530ax7lybQR9',
      'QWlxJ3aLq31R', 'Pdjw3397VQAp', 'yQZXb5dM7p15', '6a5P0jkAWrYm',
      'k7MRrlmGLVLJ', 'zKAGvpdZWy3m', '6w5G8RxKV1Qp', 'E6AG3w1PpLW5',
      '6n1y9PP8KaQ0', 'aorqYX06rPl9', '6XjybJdmwZP5', 'yZB7l85B5JY5',
      '0gBGxw3gx9d3', 'MVyAjMpg0EA7', 'mG5G90q6QE6Y', 'D7B5azQLv6r3',
    ];
    const seen = new Set<string>();
    const known = new Set(options?.knownIds);
    const anchors = new Set(options?.anchors);
    let posts: Post[] = [];
    while (pending.length) {
      const id = pending.shift()!;
      if (seen.has(id) || EXCLUDED_IDS.has(id)) continue;
      if (seen.size >= (options ? 20 : 60)) throw new Error('PAGE_LIMIT_REACHED');
      seen.add(id);
      const response = await page.goto('https://www.zfrontier.com/app/flow/' + id, {
        waitUntil: 'domcontentloaded', timeout: 30000,
      });
      if (options && (response?.status() === 404 || response?.status() === 410)) continue;
      if (!response?.ok()) throw new Error('zFrontier returned HTTP ' + (response?.status() ?? 'unknown'));
      const finalUrl = new URL(page.url());
      if (finalUrl.origin !== 'https://www.zfrontier.com' || !finalUrl.pathname.startsWith('/app/flow/')) {
        throw new Error('zFrontier did not return a public article');
      }
      await page.locator('article.post-article').waitFor({ state: 'attached' });
      if (options && anchors.has(id)) await page.locator('.more-post a.post').first().waitFor({ state: 'attached' });
      const raw = await page.evaluate((id): PublicArticle => {
        const article = document.querySelector('article.post-article')!;
        const heading = document.querySelector('h1');
        const owner = heading?.parentElement;
        return { id, title: heading?.textContent?.trim() || '',
          author: owner?.querySelector('.author-row > div')?.textContent?.trim() || '',
          html:article.querySelector('.html-wrap')?.innerHTML||'',text: (article as HTMLElement).innerText,
          images: Array.from(article.querySelectorAll('img')).map(i => i.getAttribute('data-src') || i.getAttribute('src') || ''),
          published: Array.from(owner?.querySelectorAll('[title]') || []).map(e => e.getAttribute('title') || '').find(v => /^\d{4}-\d{2}-\d{2} /.test(v)) || '',
          tags: Array.from(owner?.querySelectorAll('.author-row a[href^="/app/tag/"]') || []).map(e=>e.textContent?.trim() || ''),
          recent: Array.from(document.querySelectorAll('.more-post a.post')).filter(e => e.querySelector('.author')?.textContent?.trim() === 'by Daifuku diy').map(e=>e.getAttribute('href') || ''),
        };
      }, id);
      if (!EXCLUDED_IDS.has(id)) posts = mergePosts(posts, [publicPost(raw)]);
      for (const href of raw.recent) {
        const match = /^\/app\/flow\/([a-zA-Z0-9_-]{4,100})$/.exec(href);
        if (match && !known.has(match[1]) && !seen.has(match[1]) && !pending.includes(match[1])) pending.push(match[1]);
      }
      if (pending.length) await new Promise(resolve => setTimeout(resolve, 1000));
    }
    return posts;
  } finally { clearTimeout(timeout); await browser.close(); }
}
