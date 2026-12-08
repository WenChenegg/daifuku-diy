'use client';
import {T,LanguageSelect,useTranslation} from '@/components/Language';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
export default function Nav() {
  const pathname = usePathname().replace(/\/$/, '') || '/'; const t=useTranslation();
  const links = [
    { href: '/products', label: '作品', english: 'Objects' },
    { href: '/journal', label: '誌記', english: 'Journal' },
    { href: '/dealers', label: '經銷商', english: 'Dealers' },
    { href: '/about', label: '關於', english: 'Studio' },
  ];
  return <header className="nav"><div className="container nav-inner"><Link className="brand" href="/" aria-label="Daifuku diy 首頁"><strong className="brand-word">Dai<span className="brand-letter-f">f</span>uku</strong><span>diy</span><b aria-hidden="true">•</b></Link><nav aria-label={t('主要導覽')}>{links.map(link => <Link key={link.href} href={link.href} aria-current={pathname === link.href ? 'page' : pathname.startsWith(link.href + '/') ? 'location' : undefined}><T>{link.label}</T></Link>)}</nav><div className="nav-account-tools"><label className="nav-language-control">Language<LanguageSelect/></label></div></div></header>;
}






