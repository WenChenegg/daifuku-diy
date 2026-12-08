import {T} from '@/components/Language';
import Link from 'next/link';
export default function NotFound() { return <main id="main" className="container empty-state"><span className="eyebrow">404 / NOT FOUND</span><h1><T>這裡還沒有作品。</T></h1><Link className="button dark" href="/products"><T>回到作品列表 ↗</T></Link></main>; }
