import {T} from '@/components/Language';
import { brand } from '@/data/brand';
import PostImage from '@/components/PostImage';
import Link from 'next/link';
export const metadata = { title: '關於工作室' };
export default function About() { return <main id="main" className="container"><div className="page-head"><span className="eyebrow">INDEPENDENT DESIGN STUDIO</span><h1>Small details.<br/><em>Personal objects.</em></h1></div><div className="about-layout"><PostImage src={brand.avatar} alt="Daifuku diy 品牌頭像" className="avatar" priority/><div><span className="eyebrow">MEET THE STUDIO</span><h2><T>我們是 Daifuku diy。</T></h2><p><T>從客製鍵盤周邊、航插線到原創桌搭產品，</T><br/><T>探索一張桌面能有多少自己的樣子。</T></p><p><T>這裡收錄我們的作品，也記錄作品從想法到製作的過程。</T><br/><T>你可以在誌記裡，找到來自 zFrontier 的更新。</T></p><Link className="button dark" href="/journal"><T>閱讀工作室誌記 ↗</T></Link></div></div></main>; }
