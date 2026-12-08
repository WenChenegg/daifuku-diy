'use client';
import { useState } from 'react';
import { siteAsset } from '@/lib/site-assets';
const local: Record<string, string> = {
  'https://img.zfrontier.com/post/FhEOE27xgEFuT62lJ2RMCsg3rqrS.jpg': '/images/fine-black-cable.jpg',
  'https://img.zfrontier.com/post/FppRVW04D9f2sHkjnZ39v1XgjoFs.png': '/images/daifuku-avatar.png',
};
export default function PostImage({ src, alt, className = '', priority = false }: { src?: string; alt: string; className?: string; priority?: boolean }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return <div className={'image-empty ' + className} role="img" aria-label={alt + '，圖片整理中'}><span>DAIFUKU<br/><i>studio archive</i></span></div>;
  return <img className={className} src={siteAsset(local[src] ?? src)} alt={alt} loading={priority ? 'eager' : 'lazy'} decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(true)} />;
}
