import { siteAsset } from '@/lib/site-assets';
import { T } from '@/components/Language';
import { getDealers } from '@/lib/dealers';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Dealers | Daifuku diy' };

export default async function Dealers() {
  const items = (await getDealers()).filter((item) => item.enabled).sort((a, b) => a.order - b.order);
  const regions = [...new Set(['中國', '台灣', '日本', '新加坡', '美國', '加拿大', ...items.map((item) => item.region)])];

  return (
    <main id="main" className="container">
      <div className="page-head">
        <span className="eyebrow">DAIFUKU DIY / DEALERS</span>
        <h1><T>各地經銷商</T></h1>
        <p><T>查看各地經銷商的店家網站與社群連結，了解商品及購買方式。</T></p>
      </div>
      {regions.length > 0 && (
        <nav className="dealer-regions" aria-label="Regions">
          {regions.map((region, index) => <a key={region} href={'#region-' + index}><T>{region}</T></a>)}
        </nav>
      )}
      {regions.map((region, index) => {
        const dealers = items.filter((item) => item.region === region);
        return (
          <section className="product-section" id={'region-' + index} key={region}>
            <h2><T>{region}</T></h2>
            {!dealers.length && <p><T>經銷商聯絡資訊整理中。</T></p>}
            <div className="dealer-grid">
              {dealers.map((dealer) => (
                <article className="dealer-card" key={dealer.id}>
                  {dealer.brandImage && <img className="dealer-brand-image" src={siteAsset(dealer.brandImage)} alt={dealer.name + ' 品牌圖'} loading="lazy" referrerPolicy="no-referrer" />}
                  <h3>{dealer.name}</h3>
                  {dealer.note && <p style={{ whiteSpace: 'pre-wrap' }}>{dealer.note}</p>}
                  <div className="dealer-contacts">
                    {dealer.website && <a className="button dark" href={dealer.website} target="_blank" rel="noopener noreferrer"><T>店家網站</T> ↗</a>}
                    {dealer.links.map((link, linkIndex) => (
                      <a className="button" key={linkIndex} href={link.url} target="_blank" rel="noopener noreferrer">{link.label} ↗</a>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          </section>
        );
      })}
      {!items.length && <p className="empty-state"><T>經銷商聯絡資訊整理中。</T></p>}
    </main>
  );
}
