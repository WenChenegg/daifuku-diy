'use client';
import { useState } from 'react';

export default function PagesExportButton() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function exportContent() {
    setBusy(true);
    setMessage('');
    try {
      const response = await fetch('/api/pages-export', { method: 'POST' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setMessage(`已匯出 ${result.works} 件作品、${result.dealers} 家經銷商、${result.posts} 篇誌記。推送 pages-content 到 GitHub 後，網站會自動發布。`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '匯出失敗');
    } finally {
      setBusy(false);
    }
  }
  return <div><button type="button" className="button dark" disabled={busy} onClick={exportContent}>{busy ? '匯出中…' : '匯出公開內容'}</button><p role="status">{message}</p></div>;
}
