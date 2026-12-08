import 'server-only';
import { normalizeResponse } from './normalize';
import type { SourceAdapter, Page } from './types';

const endpoint = 'https://www.zfrontier.com/v2/user/flow';
export type RequestFields = { time: string; page: string; uid: string; tagId: string; keywords: string };

// Replace this function when a documented, authorized signing implementation becomes available.
// The signer must sign THIS request's fields and return { "t": "..." }.
async function signature(fields: RequestFields, deadline: AbortSignal): Promise<string> {
  const url = process.env.ZF_SIGNER_URL;
  if (!url) throw new Error('SIGNER_NOT_CONFIGURED');
  if (new URL(url).protocol !== 'https:') throw new Error('SIGNER_REQUIRES_HTTPS');
  const response = await fetch(url, {
    method: 'POST', redirect: 'error', cache: 'no-store', signal: AbortSignal.any([deadline, AbortSignal.timeout(5000)]),
    headers: { 'Content-Type': 'application/json', ...(process.env.ZF_SIGNER_SECRET ? { Authorization: `Bearer ${process.env.ZF_SIGNER_SECRET}` } : {}) },
    body: JSON.stringify(fields),
  });
  if (!response.ok) throw new Error('SIGNER_FAILED');
  const body = await response.json();
  if (typeof body.t !== 'string' || !body.t || body.t.length > 2048) throw new Error('INVALID_SIGNATURE');
  return body.t;
}

async function fetchPage(page: number, authenticated: boolean, deadline: AbortSignal): Promise<Page> {
  const fields: RequestFields = { time: String(Math.floor(Date.now() / 1000)), page: String(page), uid: '3436535', tagId: '', keywords: '' };
  const t = authenticated ? await signature(fields, deadline) : '';
  const headers: Record<string, string> = { 'Content-Type': 'application/x-www-form-urlencoded' };
  if (authenticated) {
    if (process.env.ZF_COOKIE) headers.Cookie = process.env.ZF_COOKIE;
    if (process.env.ZF_CSRF_TOKEN) headers['X-CSRF-Token'] = process.env.ZF_CSRF_TOKEN;
    if (process.env.ZF_AUTHORIZATION) headers.Authorization = process.env.ZF_AUTHORIZATION;
  }
  const response = await fetch(endpoint, {
    method: 'POST', headers, body: new URLSearchParams({ ...fields, t }),
    redirect: 'error', cache: 'no-store', signal: AbortSignal.any([deadline, AbortSignal.timeout(8000)]),
  });
  if (!response.ok) throw new Error('SOURCE_HTTP_ERROR');
  const body = await response.text();
  if (body.length > 5_000_000) throw new Error('RESPONSE_TOO_LARGE');
  let json: unknown;
  try { json = JSON.parse(body); } catch { throw new Error('SOURCE_NOT_JSON'); }
  return normalizeResponse(json);
}

export function createAdapter(): SourceAdapter {
  if (process.env.ZF_ADAPTER === 'public-browser') return { async fetchPage(page) {
    if (page !== 1) return { posts: [], hasMore: false };
    // Next resolves the TypeScript module in the server bundle; the test
    // compiler uses Node16 resolution and needs the diagnostic suppressed.
    // @ts-ignore -- runtime import is resolved by Next's bundler.
    const { fetchPublicPosts } = await import('./public-browser');
    return { posts: await fetchPublicPosts(), hasMore: false };
  } };
  const deadline = AbortSignal.timeout(45000);
  const mode = process.env.ZF_ADAPTER ?? 'auto';
  if (!['auto', 'anonymous', 'authenticated'].includes(mode)) throw new Error('INVALID_ADAPTER');
  let selected: 'anonymous' | 'authenticated' | undefined = mode === 'auto' ? undefined : mode as 'anonymous' | 'authenticated';
  return { async fetchPage(page) {
    if (selected) return fetchPage(page, selected === 'authenticated', deadline);
    try {
      const result = await fetchPage(page, false, deadline);
      selected = 'anonymous'; return result;
    } catch {
      if (!process.env.ZF_SIGNER_URL) throw new Error('AUTH_ADAPTER_REQUIRED');
      const result = await fetchPage(page, true, deadline);
      selected = 'authenticated'; return result;
    }
  } };
}

