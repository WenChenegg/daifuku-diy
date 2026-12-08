import { currentUser, exclusive } from '@/lib/admin-auth';
import { exportPagesContent } from '@/lib/pages-export';

export async function POST(request: Request) {
  const origin = request.headers.get('origin');
  if (!origin || URL.parse(origin)?.host !== request.headers.get('host')) {
    return Response.json({ error: '來源不符' }, { status: 403 });
  }
  return exclusive(async () => {
    if ((await currentUser())?.role !== 'admin') {
      return Response.json({ error: '需要管理員權限' }, { status: 403 });
    }
    try {
      return Response.json(await exportPagesContent());
    } catch (error) {
      console.error('[pages-export]', error);
      return Response.json({ error: '匯出失敗，請檢查照片檔案與資料夾權限。' }, { status: 500 });
    }
  });
}
