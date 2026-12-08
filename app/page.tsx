import {T} from '@/components/Language';
import Link from 'next/link';
import { getContent } from '@/lib/content';
import {getWorks} from '@/lib/work-settings';
import { brand } from '@/data/brand';
import PostImage from '@/components/PostImage';
import PostCard from '@/components/PostCard';
import { getHomeImage } from '@/lib/home-image';
export const dynamic = 'force-dynamic';
export default async function Home() {
  const { posts } = await getContent();
  const homeImage = await getHomeImage();
  const featured=(await getWorks()).filter(w=>!w.hidden&&!w.deleted&&w.catalog&&w.featured);
  return <main id="main">
    <section className="hero container"><div className="hero-top"><span className="eyebrow"><i className="dot"/> OBJECTS FOR YOUR EVERYDAY</span><span className="eyebrow"><T>鍵盤周邊 · 線材 · 桌面日常</T></span></div><h1>Dai<span className="hero-letter-f">f</span>uku <em>diy.</em></h1><div className="hero-layout"><div className="hero-copy"><span className="edition">01 — THE STUDIO</span><h2><T>把喜歡的細節，</T><br/><T>留在每一天。</T></h2><p><T>從一條線材開始，</T><br/><T>讓桌面成為自己的模樣。</T></p><Link className="button dark" href="/products"><T>探索作品</T><span>↗</span></Link><span className="hero-caption">Designed for the desk.<br/>Built for enthusiasts.</span></div><Link className="hero-visual" href="/about"><span className="visual-corner">THE DAIFUKU MARK<br/>EST. IN CURIOSITY</span><PostImage src={homeImage || brand.avatar} alt="Daifuku diy 黑貓與線材品牌標誌" priority className="hero-mark"/><div className="visual-label"><span><small>INDEPENDENT & ORIGINAL</small>A little detail. A lot of character.</span><span className="round-arrow" aria-hidden="true">↗</span></div></Link></div><div className="hero-bottom"><span>INDEPENDENT IDEAS. PERSONAL OBJECTS.</span><span>SCROLL TO EXPLORE ↓</span></div></section>
    <section className="section container"><div className="section-heading"><div><span className="eyebrow">01 / SELECTED OBJECTS</span><h2><T>日常裡的作品。</T></h2></div><Link className="text-link" href="/products"><T>全部作品 ↗</T></Link></div><div className="collection-grid">{featured.map((p, index) => <Link href={'/products/' + p.id} className={'collection-card tone-' + index} key={p.id}><div className="collection-type">{p.cover ? <PostImage src={p.cover} alt={p.title + ' 作品圖片'} className="collection-image"/> : <><span>{String(index + 1).padStart(2, '0')}</span><p>{p.english}</p><small>DAIFUKU DIY COLLECTION</small></>}</div><div className="collection-meta"><div><span className="eyebrow"><T>{p.category}</T></span><h3><T>{p.title}</T></h3></div><span aria-hidden="true">↗</span></div></Link>)}</div></section>
    <section className="studio-strip"><div className="container studio-layout"><span className="eyebrow">A NOTE FROM THE STUDIO</span><div><h2><T>小小的物件，</T><br/><T>也值得認真對待。</T></h2><p><T>關於材質、線條，還有使用時的感受。</T><br/><T>我們把對鍵盤與桌搭的喜歡，放進每一次創作。</T></p><Link className="text-link" href="/about"><T>認識 Daifuku diy ↗</T></Link></div></div></section>
    <section className="section container"><div className="section-heading"><div><span className="eyebrow">02 / STUDIO JOURNAL</span><h2><T>作品之外，製作之中。</T></h2></div><Link className="text-link" href="/journal"><T>全部誌記 ↗</T></Link></div><div className="journal-grid">{posts.slice(0, 3).map(post => <PostCard key={post.id} post={post}/>)}</div></section>
  </main>;
}

