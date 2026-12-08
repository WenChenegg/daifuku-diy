import Link from 'next/link';
import {T} from '@/components/Language';
import {getWorks} from '@/lib/work-settings';
import {getTranslation} from '@/lib/locale';
import PostImage from '@/components/PostImage';
export const dynamic='force-dynamic';
export async function generateMetadata(){const t=await getTranslation();return {title:t('作品')}}
export default async function Products(){const t=await getTranslation();const works=(await getWorks()).filter(p=>!p.hidden&&!p.deleted&&p.catalog);const categories=[...new Set(works.map(p=>p.category))];return <main id="main" className="container"><div className="page-head"><span className="eyebrow"><T>作品集 / DAIFUKU DIY</T></span><h1><T>物件。</T><br/><em><T>有自己的樣子。</T></em></h1><p><T>線材、配色與製作紀錄。</T></p></div>{categories.map(category=><section className="product-section" key={category}><div className="section-heading"><h2><T>{category}</T></h2></div><div className="products-grid">{works.filter(p=>p.category===category).map(p=><Link key={p.id} href={'/products/'+encodeURIComponent(p.id)} className="collection-card"><div className="collection-type"><PostImage key={p.cover} src={p.cover} alt={t(p.title)} className="collection-image"/></div><div className="collection-meta"><div><span className="eyebrow"><T>{p.color}</T></span><h2><T>{p.title}</T></h2><span><T>查看作品詳情 ↗</T></span></div></div></Link>)}</div></section>)}</main>}

