import 'server-only';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

export async function getHomeImage() {
  try {
    const value = JSON.parse(await readFile(path.resolve('.data/home-image.json'), 'utf8'));
    return typeof value?.src === 'string' ? value.src : null;
  } catch { return null; }
}
