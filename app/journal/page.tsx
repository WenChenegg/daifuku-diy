import { T } from '@/components/Language';
import { getContent } from '@/lib/content';
import JournalList from '@/components/JournalList';
export const dynamic = 'force-dynamic';
export const metadata = { title: '誌記' };

export default async function Journal() {
  const { posts } = await getContent();
  return <main id="main" className="container">
    <div className="page-head">
      <span className="eyebrow">NOTES, PROCESS & EVERYTHING IN BETWEEN</span>
      <h1>Journal.<br/><em><T>工作室的日常。</T></em></h1>
      <p><T>從靈感到製作，收藏 Daifuku diy 在 zFrontier 的作品紀錄。</T></p>
    </div>
    <JournalList posts={posts.map(({ html: _html, ...post }) => post)}/>
  </main>;
}
