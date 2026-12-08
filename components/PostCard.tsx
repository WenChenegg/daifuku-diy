import {T} from '@/components/Language';
import Link from 'next/link';
import PostImage from './PostImage';
import type { Post } from '@/lib/zfrontier/types';
export function formatDate(date: string | null) {
  return date ? new Intl.DateTimeFormat('zh-TW', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'Asia/Taipei' }).format(new Date(date)) : '日期待補';
}
export default function PostCard({ post }: { post: Post }) {
  return <article className="post-card"><Link href={'/journal/' + post.id}>{post.images[0]&&<PostImage src={post.images[0]} alt={post.title} className="journal-cover"/>}<div className="post-meta"><span className="eyebrow">STUDIO JOURNAL</span><time dateTime={post.createdAt ?? undefined}>{formatDate(post.createdAt)}</time></div><h3>{post.title}</h3>{post.text && <p>{post.text.slice(0, 140)}</p>}<span className="text-link"><T>閱讀紀錄</T><span aria-hidden="true">↗</span></span></Link><a className="journal-source" href={post.url} target="_blank" rel="noopener noreferrer">zFrontier 原文 ↗</a></article>;
}
