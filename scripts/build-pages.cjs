const fs = require('node:fs/promises');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const stage = path.join(root, '.pages-build');
const output = path.join(root, 'out');
const data = path.resolve(root, process.env.PAGES_CONTENT_DIR || 'pages-content');

async function main() {
  const basePath = (process.env.PAGES_BASE_PATH || '').replace(/\/$/, '');
  if (basePath && !/^\/[\w.-]+(?:\/[\w.-]+)*$/.test(basePath)) throw new Error('Invalid Pages base path');
  if (basePath.split('/').some(part => part === '.' || part === '..')) throw new Error('Invalid Pages base path');
  const manifest = JSON.parse(await fs.readFile(path.join(data, 'content.json'), 'utf8'));
  if (manifest.version !== 1) throw new Error('Unsupported public content format');
  await fs.rm(stage, { recursive: true, force: true });
  await fs.mkdir(stage, { recursive: true });

  // Allowlist public routes and their view files. Build without the live app's
  // routes, private storage, runtime configuration, and environment files.
  for (const file of [
    'app/layout.tsx', 'app/page.tsx', 'app/globals.css', 'app/icon.png', 'app/not-found.tsx',
    'app/about/page.tsx', 'app/dealers/page.tsx', 'app/products/page.tsx', 'app/products/[slug]/page.tsx',
    'app/journal/page.tsx', 'app/journal/[id]/page.tsx',
    'components/Footer.tsx', 'components/Nav.tsx', 'components/Language.tsx',
    'components/PostImage.tsx', 'components/PostCard.tsx', 'components/JournalList.tsx',
    'lib/site-assets.ts', 'lib/translations.ts', 'lib/zh-hans.json', 'lib/zfrontier/types.ts',
    'data/brand.ts', 'postcss.config.js', 'tailwind.config.ts', 'tsconfig.json', 'package.json',
  ]) {
    const target = path.join(stage, file);
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.copyFile(path.join(root, file), target);
    if (file.endsWith('page.tsx')) {
      const content = await fs.readFile(target, 'utf8');
      await fs.writeFile(target, content.replace(/^export const dynamic\s*=\s*'force-dynamic';\r?\n/m, ''));
    }
  }
  await fs.cp(path.join(root, 'public'), path.join(stage, 'public'), { recursive: true });
  const photos = [
    manifest.avatar, ...manifest.publicWorks.map(work => work.cover),
    ...manifest.publicDealers.map(dealer => dealer.brandImage),
  ];
  for (const src of new Set(photos)) {
    if (!/^\/site-media\/[a-f0-9-]{36}\.(png|jpg|webp)$/i.test(src)) continue;
    const dest = path.join(stage, 'public', src.slice(1));
    await fs.mkdir(path.dirname(dest), { recursive: true });
    await fs.copyFile(path.join(data, src.slice(1)), dest);
  }

  const exclusions = new Set([...manifest.excludedPostIds, 'XMBdyA8Xb67A']);
  const posts = new Map(manifest.journal.posts.map(post => [post.id, post]));
  try {
    const snapshot = JSON.parse(await fs.readFile(path.join(data, 'journal.json'), 'utf8'));
    for (const post of snapshot.posts) {
      const old = posts.get(post.id);
      if (!old || (snapshot.syncedAt || '') >= (manifest.journal.syncedAt || '')) {
        posts.set(post.id, { ...post, html: post.html || old?.html });
      }
    }
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  const journal = [...posts.values()].filter(post => !exclusions.has(post.id))
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '') || a.id.localeCompare(b.id));

  await fs.writeFile(path.join(stage, 'data/release.json'), JSON.stringify({
    works: manifest.publicWorks, dealers: manifest.publicDealers, avatar: manifest.avatar, journal,
  }));
  await fs.writeFile(path.join(stage, 'next.config.js'), `module.exports = {
    output: 'export', trailingSlash: true, basePath: ${JSON.stringify(basePath)},
    turbopack: { root: ${JSON.stringify(root)} },
  };`);
  for (const [name, source] of Object.entries({
    content: "import data from '@/data/release.json';\nimport type {Post} from './zfrontier/types';\nexport async function getContent(){return {posts:data.journal as Post[]}}",
    'work-settings': "import data from '@/data/release.json';\nexport async function getWorks(){return (data.works as Array<{id:string;title:string;category:string;color:string;cover:string;url:string;featured:boolean;english:string;summary:string;description:string;designer:string;seriesStatus:string;note:string}>).map(work=>({...work,hidden:false,deleted:false,catalog:true}))}",
    dealers: "import data from '@/data/release.json';\nexport async function getDealers(){return data.dealers as Array<{id:string;name:string;region:string;note:string;order:number;enabled:boolean;brandImage:string;website:string;links:{label:string;url:string}[]}>}",
    'home-image': "import data from '@/data/release.json';\nexport async function getHomeImage(){return data.avatar}",
    locale: "import {translate,type Locale} from './translations';\nexport async function getLocale():Promise<Locale>{return 'zh-Hant'}\nexport async function getTranslation(){return (text:string)=>translate(text,'zh-Hant')}",
    'journal-format': await fs.readFile(path.join(root, 'lib/journal-format.ts'), 'utf8'),
  })) {
    await fs.writeFile(path.join(stage, 'lib', name + '.ts'), source);
  }
  await fs.appendFile(path.join(stage, 'app/journal/[id]/page.tsx'), '\nexport async function generateStaticParams(){return (await getContent()).posts.map(post=>({id:post.id}))}\n');
  await fs.appendFile(path.join(stage, 'app/products/[slug]/page.tsx'), '\nexport async function generateStaticParams(){return (await getWorks()).map(work=>({slug:work.id}))}\n');

  const run = spawnSync(process.execPath, [path.join(root, 'node_modules/next/dist/bin/next'), 'build'], {
    cwd: stage, stdio: 'inherit', env: { ...process.env, NEXT_PUBLIC_PAGES_BASE_PATH: basePath },
  });
  if (run.status !== 0) throw run.error || new Error('Pages build failed');
  await fs.writeFile(path.join(stage, 'out', '.nojekyll'), '');
  await fs.rm(output, { recursive: true, force: true });
  await fs.rename(path.join(stage, 'out'), output);
  console.log(`GitHub Pages export: ${journal.length} journal posts, ${manifest.publicWorks.length} works, ${manifest.publicDealers.length} dealers.`);
}

main().catch(error => { console.error(error); process.exitCode = 1; });
