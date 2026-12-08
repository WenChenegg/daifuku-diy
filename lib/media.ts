import 'server-only';
import {access} from 'node:fs/promises';
import path from 'node:path';
export const mediaDir=path.join(process.cwd(),'.data','media');
export async function validateImage(src:unknown,original:string[]=[]){if(typeof src!=='string'||src.length>2000)throw Error('圖片設定不正確');if(!src)return;if(original.includes(src))return;const match=src.match(/^\/api\/media\/([a-f0-9-]{36}\.(png|jpg|webp))$/);if(!match)throw Error('請選擇作品原圖或上傳照片');await access(path.join(mediaDir,match[1]))}
