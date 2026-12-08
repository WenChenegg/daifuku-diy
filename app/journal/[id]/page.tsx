import {getJournalHtml} from '@/lib/journal-format';
import {T} from '@/components/Language';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getContent } from '@/lib/content';
import PostImage from '@/components/PostImage';
import { formatDate } from '@/components/PostCard';
export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: Props) { const { id } = await params; const { posts } = await getContent(); return { title: posts.find(p => p.id === id)?.title ?? '誌記未找到' }; }
export default async function JournalPost({ params }: Props) {
  const { id } = await params; const { posts } = await getContent();
  const post = posts.find(p => p.id === id); if (!post) notFound();const html=await getJournalHtml(post.id,post.html);
  return <main id="main" className="container article"><Link className="back-link" href="/journal"><T>← 回到全部誌記</T></Link><header><span className="eyebrow">DAIFUKU DIY / {formatDate(post.createdAt)}</span><h1>{post.title}</h1><a className="text-link" href={post.url} target="_blank" rel="noopener noreferrer"><T>zFrontier 原始貼文 ↗</T></a></header><div className="article-body">{html?<div className="zf-article-content" dangerouslySetInnerHTML={{__html:html}}/>:post.text ? <p className="whitespace-pre-wrap">{post.text}</p> : <p><T>完整製作進度與討論，請閱讀 zFrontier 原始貼文。</T></p>}</div>{!html&&post.images.map((src, i) => <figure key={src}><PostImage src={src} alt={post.title + '，貼文附圖 ' + (i + 1)} className="article-image" priority={i === 0}/><figcaption>zFrontier 貼文附圖 / {String(i + 1).padStart(2, '0')}</figcaption></figure>)}<div className="article-body"><a className="button dark" href={post.url} target="_blank" rel="noopener noreferrer"><T>前往 zFrontier 閱讀 ↗</T></a></div></main>;
}
