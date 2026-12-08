const { isDeepStrictEqual } = require('node:util');
const { randomUUID } = require('node:crypto');
const fs = require('node:fs/promises');
const path = require('node:path');
const { fetchPublicPosts } = require('../.test-build/lib/zfrontier/public-browser.js');
const { fetchPagesFeed, parsePagesFeed } = require('../.test-build/lib/zfrontier/pages-feed.js');
const { mergePosts } = require('../.test-build/lib/zfrontier/normalize.js');
const { cleanJournalHtml } = require('../.test-build/lib/journal-format.js');

async function read(file) {
  return JSON.parse((await fs.readFile(file, 'utf8')).replace(/^\uFEFF/, ''));
}

function cleanPost(post) {
  return {
    ...post,
    html: cleanJournalHtml(post.html || ''),
    tags: post.tags.map(tag => tag.trim()).filter(Boolean),
    images: [...new Set(post.images)],
  };
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args[0] === '--dry-run';
  const inputArgs = dryRun ? args.slice(1) : args;
  if (inputArgs.length > 1 || (inputArgs[0] && !dryRun)) {
    throw Error('Usage: npm run pages:sync -- [--dry-run [example-feed.json]]');
  }
  const dir = path.resolve(process.env.PAGES_CONTENT_DIR || 'pages-content');
  const manifest = await read(path.join(dir, 'content.json'));
  const file = path.join(dir, 'journal.json');
  const excluded = new Set([...manifest.excludedPostIds, 'XMBdyA8Xb67A']);
  const previous = await read(file).catch(error => {
    if (error.code !== 'ENOENT') throw error;
    return { posts: [], syncedAt: null };
  });
  const known = (previous.syncedAt || '') >= (manifest.journal.syncedAt || '')
    ? mergePosts(manifest.journal.posts, previous.posts)
    : mergePosts(previous.posts, manifest.journal.posts);
  const anchors = known.filter(post => !excluded.has(post.id)).slice(0, 3).map(post => post.id);
  let fetched;
  if (inputArgs[0]) {
    fetched = parsePagesFeed(await read(inputArgs[0]));
  } else if (process.env.ZF_PAGES_FEED_URL) {
    fetched = await fetchPagesFeed(process.env.ZF_PAGES_FEED_URL, process.env.ZF_PAGES_FEED_TOKEN);
  } else {
    if (!anchors.length) throw Error('Export public journal posts before enabling browser sync');
    fetched = await fetchPublicPosts({ anchors, knownIds: known.map(post => post.id) });
  }
  if (!fetched.length) throw Error('No public author posts returned');

  const baseline = new Map(known.map(post => [post.id, cleanPost(post)]));
  const changed = fetched.filter(post => !excluded.has(post.id)).map(post => {
    const old = baseline.get(post.id);
    return cleanPost({ ...post, html: post.html || (post.text === old?.text ? old.html : '') });
  }).filter(post => {
    const old = baseline.get(post.id);
    return !old || !isDeepStrictEqual({ ...old, provenance: post.provenance }, post);
  });
  if (dryRun || !changed.length) {
    console.log(`Checked ${fetched.length} posts; ${changed.length} new or changed.${dryRun ? ' No files written.' : ''}`);
    return;
  }

  // Store the current merged journal so old deltas cannot be made newer again by a later run.
  const posts = mergePosts(known.map(cleanPost), changed).filter(post => !excluded.has(post.id));
  const staged = file + '.' + randomUUID() + '.tmp';
  try {
    await fs.writeFile(staged, JSON.stringify({ version: 1, syncedAt: new Date().toISOString(), posts }, null, 2) + '\n');
    await fs.rename(staged, file);
  } finally {
    await fs.rm(staged, { force: true });
  }
  console.log(`Updated ${changed.length} public journal entries.`);
}

main().catch(error => { console.error('Journal sync failed:', error.message); process.exitCode = 1; });
