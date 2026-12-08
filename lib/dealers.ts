import 'server-only';
import { readTrash } from './trash';
import { readFile, writeFile, mkdir, rename } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import path from 'node:path';

export type DealerLink = { label: string; url: string };
export type Dealer = {
  id: string;
  region: string;
  name: string;
  brandImage: string;
  website: string;
  links: DealerLink[];
  note: string;
  enabled: boolean;
  order: number;
};

const file = path.join(process.cwd(), '.data', 'dealers.json');

function legacyLinkLabel(url: string) {
  try {
    const hostname = new URL(url).hostname.toLowerCase();
    if (hostname.includes('discord')) return 'Discord';
    if (hostname.includes('instagram')) return 'Instagram';
    if (hostname.includes('facebook')) return 'Facebook';
    if (hostname === 'line.me' || hostname.endsWith('.line.me')) return 'LINE';
    if (hostname.includes('threads')) return 'Threads';
    if (hostname.includes('youtube')) return 'YouTube';
  } catch {
    // Keep an unrecognized legacy value as a generic shop website.
  }
  return '';
}

function normalizeDealer(value: Record<string, unknown>): Dealer {
  const legacyUrl = typeof value.url === 'string' ? value.url.trim() : '';
  const links = Array.isArray(value.links)
    ? value.links.flatMap((entry) => {
        if (!entry || typeof entry !== 'object') return [];
        const link = entry as Record<string, unknown>;
        return typeof link.label === 'string' && typeof link.url === 'string'
          ? [{ label: link.label, url: link.url }]
          : [];
      })
    : [];
  let website = typeof value.website === 'string' ? value.website : '';

  if (!website && legacyUrl) {
    const label = legacyLinkLabel(legacyUrl);
    if (label && !links.some((link) => link.url === legacyUrl)) links.unshift({ label, url: legacyUrl });
    else if (!label) website = legacyUrl;
  }

  return {
    id: typeof value.id === 'string' ? value.id : randomUUID(),
    region: typeof value.region === 'string' ? value.region : '',
    name: typeof value.name === 'string' ? value.name : '',
    brandImage: typeof value.brandImage === 'string' ? value.brandImage : '',
    website,
    links,
    note: typeof value.note === 'string' ? value.note : '',
    enabled: value.enabled === true,
    order: typeof value.order === 'number' && Number.isFinite(value.order) ? value.order : 0,
  };
}

async function getAllDealers(): Promise<Dealer[]> {
  try {
    const parsed: unknown = JSON.parse(await readFile(file, 'utf8'));
    if (!Array.isArray(parsed)) throw Error('經銷商資料格式不正確');
    return parsed.map((value) => normalizeDealer(value as Record<string, unknown>));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw error;
  }
}

export async function saveDealers(items: Dealer[]) {
  await mkdir(path.dirname(file), { recursive: true });
  const temp = file + randomUUID();
  await writeFile(temp, JSON.stringify(items, null, 2));
  await rename(temp, file);
}

export async function getDealers(includeTrash = false): Promise<Dealer[]> {
  const items = await getAllDealers();
  if (includeTrash) return items;
  const trash = await readTrash();
  return items.filter((item) => !trash['dealer:' + item.id]);
}
