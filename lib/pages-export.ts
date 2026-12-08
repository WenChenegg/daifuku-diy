import 'server-only';
import { copyFile, mkdir, readdir, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { getContent } from './content';
import { getWorks } from './work-settings';
import { getDealers } from './dealers';
import { getJournalHtml } from './journal-format';
import { getHomeImage } from './home-image';
import { readTrash } from './trash';

const releaseDir = path.resolve('pages-content');
const mediaPattern = /^\/api\/media\/([a-f0-9-]{36}\.(?:png|jpg|webp))$/i;
const publicImagePattern = /^\/images\/[\w/-]+\.(?:png|jpg|jpeg|webp|avif|gif)$/i;

function publicUrl(value: string) {
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' && !url.username && !url.password) return url.href;
  } catch {}
  return '';
}

export async function exportPagesContent() {
  const [{ posts, syncedAt }, works, dealers, trash, homeImage] = await Promise.all([
    getContent(), getWorks(), getDealers(), readTrash(), getHomeImage(),
  ]);
  await mkdir(releaseDir, { recursive: true });
  const media = new Set<string>();
  function image(src: string) {
    const match = mediaPattern.exec(src);
    if (match) {
      media.add(match[1]);
      return '/site-media/' + match[1];
    }
    return publicImagePattern.test(src) ? src : publicUrl(src);
  }

  const publicWorks = works.filter(w => w.catalog && !w.hidden && !w.deleted).map(w => ({
    id: w.id, title: w.title, category: w.category, color: w.color, cover: image(w.cover),
    url: publicUrl(w.url), featured: w.featured, order: w.order, english: w.english, summary: w.summary,
    description: w.description, designer: w.designer, seriesStatus: w.seriesStatus, note: w.note,
  }));
  const publicDealers = dealers.filter(d => d.enabled).map(d => ({
    id: d.id, name: d.name, region: d.region, note: d.note, order: d.order, enabled: true,
    brandImage: image(d.brandImage), website: publicUrl(d.website),
    links: d.links.map(l => ({ label: l.label, url: publicUrl(l.url) })).filter(l => l.url),
  }));
  const publicPosts = await Promise.all(posts.map(async post => ({
    id: post.id, title: post.title, text: post.text, images: post.images.map(image).filter(Boolean),
    url: publicUrl(post.url), createdAt: post.createdAt, tags: post.tags,
    provenance: post.provenance, html: await getJournalHtml(post.id, post.html),
  })));
  const excludedPostIds = Object.values(trash).filter(item => item.kind === 'journal').map(item => item.id);
  const avatar = image(homeImage || '');
  const mediaDir = path.join(releaseDir, 'site-media');
  await mkdir(mediaDir, { recursive: true });
  await Promise.all([...media].map(name => copyFile(path.resolve('.data', 'media', name), path.join(mediaDir, name))));

  // Write the public manifest last so a failed image copy leaves the previous release usable.
  const temp = path.join(releaseDir, '.' + randomUUID() + '.tmp');
  const manifest = { version: 1, publicWorks, publicDealers, excludedPostIds, avatar, journal: { version: 1, syncedAt, posts: publicPosts } };
  try {
    await writeFile(temp, JSON.stringify(manifest, null, 2) + '\n');
    await rename(temp, path.join(releaseDir, 'content.json'));
  } finally {
    await rm(temp, { force: true });
  }
  for (const file of await readdir(mediaDir, { withFileTypes: true })) {
    if (file.isFile() && mediaPattern.test('/api/media/' + file.name) && !media.has(file.name)) {
      await rm(path.join(mediaDir, file.name), { force: true });
    }
  }
  return { works: publicWorks.length, dealers: publicDealers.length, posts: publicPosts.length };
}
