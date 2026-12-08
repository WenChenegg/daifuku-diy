import PagesExportButton from '@/components/PagesExportButton';
import {T} from '@/components/Language';
import { getContent } from '@/lib/content';
export const dynamic = 'force-dynamic';
export default async function SettingsPage() {
 const content = await getContent();
 return <main id="main" className="container work-admin"><header><span className="eyebrow">DAIFUKU DIY / SETTINGS</span><h1><T>網站設定</T></h1></header><section className="settings-card"><div className="settings-option"><div><h2><T>zFrontier 內容來源</T></h2><p>已收錄 {content.posts.length} 篇貼文。作品名稱、分類與封面可在作品管理中調整。</p>{content.syncedAt && <p>資料更新時間：{new Date(content.syncedAt).toLocaleString('zh-TW', {timeZone:'Asia/Taipei'})}</p>}<a href="/admin"><T>前往作品管理 ↗</T></a></div></div></section><section className="settings-card"><h2>GitHub Pages 公開版</h2><p>儲存作品與經銷商後，匯出目前的公開內容，再將 pages-content 推送到網站的 GitHub 儲存庫。</p><PagesExportButton/></section></main>;
}
