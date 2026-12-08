const path = require('node:path');
const { existsSync } = require('node:fs');
const { pathToFileURL } = require('node:url');
const { registerHooks } = require('node:module');

const root = path.resolve(__dirname, '..');
// Use the same TypeScript export routine as the administrative interface.
registerHooks({
  resolve(specifier, context, nextResolve) {
    const base = specifier.startsWith('@/') ? path.join(root, specifier.slice(2))
      : specifier.startsWith('./') || specifier.startsWith('../') ? path.resolve(path.dirname(require('node:url').fileURLToPath(context.parentURL)), specifier)
      : null;
    if (base && existsSync(base + '.ts')) return nextResolve(pathToFileURL(base + '.ts').href, context);
    if (base && base.endsWith('.json') && existsSync(base)) {
      return nextResolve(pathToFileURL(base).href, { ...context, importAttributes: { type: 'json' } });
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url.startsWith('file:') && url.endsWith('.json') && context.format === 'json') {
      return nextLoad(url, { ...context, importAttributes: { type: 'json' } });
    }
    return nextLoad(url, context);
  },
});
process.chdir(root);
require('../lib/pages-export.ts').exportPagesContent().then(result => console.log(result)).catch(error => {
  console.error(error);
  process.exitCode = 1;
});
