import {T} from '@/components/Language';
import Link from 'next/link';
export default function Footer() {
  return <footer className="footer"><div className="container"><div className="footer-top"><p>Make room<br/>for something <i>yours.</i></p><div><Link href="/products"><T>探索作品 ↗</T></Link><Link href="/journal"><T>工作室誌記 ↗</T></Link><Link href="/about"><T>關於 Daifuku diy ↗</T></Link></div></div><div className="footer-bottom"><span>© {new Date().getFullYear()} Daifuku diy</span><span>DESIGNED FOR THE DESK. BUILT FOR ENTHUSIASTS.</span><span><T>細節，讓日常不同。</T></span></div></div></footer>;
}
