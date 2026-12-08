'use client';

import { useState } from 'react';
import { T } from '@/components/Language';

type ImageUploadProps = {
  value: string;
  onChange: (src: string) => void;
  disabled?: boolean;
  imageAlt?: string;
  uploadLabel?: string;
};

export default function ImageUpload({
  value,
  onChange,
  disabled = false,
  imageAlt = '目前設定照片',
  uploadLabel = '上傳照片（JPG、PNG、WebP，8 MB 以內）',
}: ImageUploadProps) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  return (
    <div className="image-upload">
      {value && <img src={value} alt={imageAlt} referrerPolicy="no-referrer" />}
      <label>
        <T>{uploadLabel}</T>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={disabled || busy}
          onChange={async (event) => {
            const input = event.currentTarget;
            const file = input.files?.[0];
            if (!file) return;
            setBusy(true);
            setMessage('');
            try {
              if (file.size > 8_000_000) throw Error('圖片需小於 8 MB');
              const response = await fetch('/api/media', {
                method: 'POST',
                headers: { 'Content-Type': file.type },
                body: file,
              });
              const body = await response.json();
              if (!response.ok) throw Error(body.error);
              onChange(body.src);
              setMessage('照片已上傳，請儲存設定後套用。');
            } catch (error) {
              setMessage(error instanceof Error ? error.message : '上傳失敗');
            } finally {
              setBusy(false);
              input.value = '';
            }
          }}
        />
      </label>
      {value && <button type="button" disabled={disabled || busy} onClick={() => onChange('')}><T>清除照片設定</T></button>}
      <p role="status"><T>{busy ? '上傳中…' : message}</T></p>
    </div>
  );
}
