'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { T, useTranslation } from './Language';
import PostCard from './PostCard';
import type { Post } from '@/lib/zfrontier/types';

const perPage = 9;

export default function JournalList({ posts }: { posts: Post[] }) {
  const t = useTranslation();
  const [query, setQuery] = useState('');
  const [input, setInput] = useState('');
  const [requestedPage, setRequestedPage] = useState(1);

  useEffect(() => {
    function readLocation() {
      const params = new URLSearchParams(window.location.search);
      const q = (params.get('q') || '').trim().slice(0, 100);
      setInput(q);
      setQuery(q);
      setRequestedPage(Math.max(1, Math.floor(Number(params.get('page'))) || 1));
    }
    readLocation();
    window.addEventListener('popstate', readLocation);
    return () => window.removeEventListener('popstate', readLocation);
  }, []);

  function update(q: string, page: number) {
    const url = new URL(window.location.href);
    if (q) url.searchParams.set('q', q);
    else url.searchParams.delete('q');
    if (page > 1) url.searchParams.set('page', String(page));
    else url.searchParams.delete('page');
    if (url.href !== window.location.href) window.history.pushState(null, '', url);
    setInput(q);
    setQuery(q);
    setRequestedPage(page);
  }

  function search(event: FormEvent) {
    event.preventDefault();
    update(input.trim().slice(0, 100), 1);
  }

  const matches = posts.filter(post =>
    [post.title, post.text, ...post.tags].join(' ').toLowerCase().includes(query.toLowerCase()),
  );
  const count = Math.max(1, Math.ceil(matches.length / perPage));
  const page = Math.min(requestedPage, count);
  return <>
    <div className="journal-toolbar">
      <span className="eyebrow">{String(matches.length).padStart(2, '0')} ENTRIES</span>
      <form role="search" onSubmit={search}>
        <label className="sr-only" htmlFor="journal-search"><T>搜尋誌記</T></label>
        <input id="journal-search" value={input} onChange={event => setInput(event.target.value)} placeholder={t('搜尋作品或關鍵字')} maxLength={100}/>
        <button type="submit" aria-label={t('搜尋')}><T>搜尋 ↗</T></button>
      </form>
    </div>
    {query && <div className="search-summary"><p>{query} · {matches.length}</p><button type="button" className="button" onClick={() => update('', 1)}><T>清除搜尋</T></button></div>}
    {matches.length ? <div className="journal-grid journal-list">
      {matches.slice((page - 1) * perPage, page * perPage).map(post => <PostCard key={post.id} post={post}/>)}
    </div> : <div className="empty-state"><h2><T>沒有找到符合的誌記。</T></h2></div>}
    {count > 1 && <nav className="pagination" aria-label={t('誌記分頁')}>
      {page > 1 && <button type="button" className="button" onClick={() => update(query, page - 1)}><T>← 上一頁</T></button>}
      <span>{page} / {count}</span>
      {page < count && <button type="button" className="button" onClick={() => update(query, page + 1)}><T>下一頁 →</T></button>}
    </nav>}
  </>;
}
