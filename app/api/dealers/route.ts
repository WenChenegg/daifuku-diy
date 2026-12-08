import { assertActive } from '@/lib/trash';
import { currentUser, exclusive } from '@/lib/admin-auth';
import { getDealers, saveDealers, type Dealer, type DealerLink } from '@/lib/dealers';
import { randomUUID } from 'node:crypto';

export async function GET() {
  if ((await currentUser())?.role !== 'admin') return Response.json({ error: '需要管理員權限' }, { status: 403 });
  return Response.json(await getDealers());
}

function validHttpsUrl(value: string) {
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  const origin = request.headers.get('origin');
  if (!origin || new URL(origin).host !== request.headers.get('host')) {
    return Response.json({ error: '來源不符' }, { status: 403 });
  }

  return exclusive(async () => {
    if ((await currentUser())?.role !== 'admin') return Response.json({ error: '需要管理員權限' }, { status: 403 });

    try {
      const body = await request.json();
      const items = await getDealers(true);
      if (body.id) await assertActive('dealer', body.id);

      if (
        typeof body.region !== 'string' || body.region.length > 100 || !body.region.trim() ||
        typeof body.name !== 'string' || body.name.length > 1000 || !body.name.trim() ||
        typeof body.brandImage !== 'string' || body.brandImage.length > 200 ||
        typeof body.website !== 'string' || body.website.length > 1000 ||
        typeof body.note !== 'string' || body.note.length > 1000 ||
        typeof body.enabled !== 'boolean' ||
        !Number.isFinite(body.order) ||
        !Array.isArray(body.links) || body.links.length > 10
      ) {
        throw Error('請填寫地區、名稱及有效資料');
      }

      if (body.brandImage && !/^\/api\/media\/[0-9a-f-]+\.(?:png|jpg|webp)$/i.test(body.brandImage)) {
        throw Error('請使用上傳的經銷商品牌圖');
      }

      const links: DealerLink[] = [];
      for (const link of body.links) {
        if (!link || typeof link.label !== 'string' || typeof link.url !== 'string' || link.label.length > 40 || link.url.length > 1000) {
          throw Error('請檢查社群連結資料');
        }
        const label = link.label.trim();
        const url = link.url.trim();
        if (!label && !url) continue;
        if (!label || !url) throw Error('每筆社群連結都需要名稱與網址');
        if (!validHttpsUrl(url)) throw Error('社群連結網址需使用 https://');
        links.push({ label, url });
      }

      const website = body.website.trim();
      if (website && !validHttpsUrl(website)) throw Error('店家網址需使用 https://');
      if (body.enabled && !website && links.length === 0) throw Error('請至少填寫店家網站或一筆社群／聯絡連結');
      if (body.id && !items.some((item) => item.id === body.id)) throw Error('找不到經銷商');

      const item: Dealer = {
        id: body.id || randomUUID(),
        region: body.region.trim(),
        name: body.name.trim(),
        brandImage: body.brandImage,
        website,
        links,
        note: body.note.trim(),
        enabled: body.enabled,
        order: body.order,
      };
      await saveDealers(body.id ? items.map((current) => current.id === body.id ? item : current) : [...items, item]);
      return Response.json({ ok: true });
    } catch (error) {
      return Response.json({ error: error instanceof Error ? error.message : '儲存失敗' }, { status: 400 });
    }
  });
}
