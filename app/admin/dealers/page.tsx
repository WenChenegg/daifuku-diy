'use client';

import { useEffect, useState } from 'react';
import TrashButton from '@/components/TrashButton';
import ImageUpload from '@/components/ImageUpload';
import { T, useTranslation } from '@/components/Language';
import type { Dealer, DealerLink } from '@/lib/dealers';

const regions = ['中國', '台灣', '日本', '新加坡', '美國', '加拿大'];
const empty: Dealer = {
  id: '',
  region: '',
  name: '',
  brandImage: '',
  website: '',
  links: [],
  note: '',
  enabled: false,
  order: 0,
};

export default function DealerAdmin() {
  const t = useTranslation();
  const [items, setItems] = useState<Dealer[]>([]);
  const [draft, setDraft] = useState<Dealer>(empty);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);

  async function load() {
    const response = await fetch('/api/dealers');
    if (!response.ok) throw Error('無法載入經銷商');
    setItems(await response.json());
  }

  useEffect(() => {
    load().catch((error) => setStatus(error.message));
  }, []);

  function pick(dealer: Dealer) {
    if (dirty && !confirm(t('放棄尚未儲存的修改？'))) return;
    setDraft({ ...dealer, links: dealer.links ?? [] });
    setDirty(false);
    setStatus('');
  }

  function edit(patch: Partial<Dealer>) {
    setDraft((current) => ({ ...current, ...patch }));
    setDirty(true);
  }

  function editLink(index: number, patch: Partial<DealerLink>) {
    edit({ links: draft.links.map((link, i) => i === index ? { ...link, ...patch } : link) });
  }

  async function submit() {
    setBusy(true);
    try {
      const response = await fetch('/api/dealers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(draft),
      });
      const body = await response.json();
      if (!response.ok) throw Error(body.error);
      await load();
      setDraft(empty);
      setDirty(false);
      setStatus('已儲存');
    } catch (error) {
      setStatus(error instanceof Error ? error.message : '儲存失敗');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main id="main" className="container work-admin">
      <h1><T>經銷商管理</T></h1>
      <div className="admin-layout">
        <aside>
          <button className="button" onClick={() => pick(empty)}><T>新增經銷商</T></button>
          <div className="admin-list">
            {items.map((dealer) => (
              <button key={dealer.id} aria-pressed={draft.id === dealer.id} onClick={() => pick(dealer)}>
                {dealer.name}
                <small>{dealer.region} · <T>{dealer.enabled ? '顯示中' : '已隱藏'}</T></small>
              </button>
            ))}
          </div>
        </aside>

        <form className="admin-editor" onSubmit={(event) => { event.preventDefault(); void submit(); }}>
          <label>
            <T>地區</T>
            <select required value={draft.region} onChange={(event) => edit({ region: event.target.value })}>
              <option value="">{t('請選擇地區')}</option>
              {!regions.includes(draft.region) && draft.region && <option value={draft.region}>{draft.region}</option>}
              {regions.map((region) => <option key={region} value={region}>{t(region)}</option>)}
            </select>
          </label>
          <label>
            <T>經銷商名稱</T>
            <input required value={draft.name} maxLength={1000} onChange={(event) => edit({ name: event.target.value })} />
          </label>
          <div className="dealer-image-field">
            <p><T>經銷商品牌圖（選填）</T></p>
            <ImageUpload key={draft.id || 'new-dealer'} value={draft.brandImage} imageAlt="經銷商品牌圖" uploadLabel="上傳品牌圖（JPG、PNG、WebP，8 MB 以內）" onChange={(brandImage) => edit({ brandImage })} />
          </div>
          <label>
            <T>店家網站</T>
            <input type="url" inputMode="url" placeholder="https://" value={draft.website} maxLength={1000} onChange={(event) => edit({ website: event.target.value })} />
          </label>

          <fieldset className="dealer-link-editor">
            <legend><T>社群／聯絡連結</T></legend>
            <p><T>可新增 Instagram、Facebook、LINE、Discord 等連結。</T></p>
            {draft.links.map((link, index) => (
              <div className="dealer-link-row" key={index}>
                <label>
                  <T>連結名稱</T>
                  <input value={link.label} maxLength={40} placeholder="Instagram、LINE、Discord…" onChange={(event) => editLink(index, { label: event.target.value })} />
                </label>
                <label>
                  <T>連結網址</T>
                  <input type="url" inputMode="url" placeholder="https://" value={link.url} maxLength={1000} onChange={(event) => editLink(index, { url: event.target.value })} />
                </label>
                <button type="button" className="dealer-remove-link" onClick={() => edit({ links: draft.links.filter((_, i) => i !== index) })}><T>移除連結</T></button>
              </div>
            ))}
            <button type="button" className="dealer-add-link" onClick={() => edit({ links: [...draft.links, { label: '', url: '' }] })}><T>新增社群／聯絡連結</T></button>
          </fieldset>

          <label><T>補充說明</T><textarea rows={3} value={draft.note} maxLength={1000} onChange={(event) => edit({ note: event.target.value })} /></label>
          <label><T>順序（小的在前）</T><input type="number" value={draft.order} onChange={(event) => edit({ order: Number(event.target.value) })} /></label>
          <label className="admin-check"><input type="checkbox" checked={draft.enabled} onChange={(event) => edit({ enabled: event.target.checked })} /><T>顯示在經銷商頁</T></label>
          <div className="dealer-contacts">
            <button className="button dark" disabled={busy || !dirty}><T>{busy ? '儲存中…' : '儲存經銷商'}</T></button>
            {draft.id && <TrashButton kind="dealer" id={draft.id} name={draft.name} />}
          </div>
          <p role="status"><T>{status}</T></p>
        </form>
      </div>
    </main>
  );
}
