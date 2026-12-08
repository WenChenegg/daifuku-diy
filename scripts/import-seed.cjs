const fs = require('node:fs');
const path = require('node:path');
const { normalizeResponse, mergePosts } = require('../.test-build/lib/zfrontier/normalize.js');
const inputs = process.argv.slice(2);
if (!inputs.length) { console.error('Usage: npm run seed:import -- response-page1.json [response-page2.json ...]'); process.exit(1); }
const file = path.join(__dirname, '../data/seed.json');
try {
  const seed = JSON.parse(fs.readFileSync(file, 'utf8'));
  // Validate every supplied page before writing. Raw tokens/headers are never retained.
  let posts = seed.posts;
  for (const input of inputs) {
    const raw = JSON.parse(fs.readFileSync(path.resolve(input), 'utf8').replace(/^\uFEFF/, ''));
    posts = mergePosts(posts, normalizeResponse(raw).posts);
  }
  if (!posts.length) throw new Error('No valid posts');
  const temp = file + '.tmp';
  fs.writeFileSync(temp, JSON.stringify({ version: 1, syncedAt: null, posts }, null, 2) + '\n');
  fs.renameSync(temp, file);
  console.log('Seed updated: ' + posts.length + ' posts. Review data/seed.json and rebuild to publish.');
} catch (e) { console.error('Import failed. Existing seed preserved. ' + e.message); process.exit(1); }
