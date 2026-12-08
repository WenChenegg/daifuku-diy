import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {mediaDir} from '@/lib/media';
export async function GET(_r:Request,{params}:{params:Promise<{id:string}>}){const {id}=await params;if(!/^[a-f0-9-]{36}\.(png|jpg|webp)$/.test(id))return new Response('Not found',{status:404});try{const b=await readFile(path.join(mediaDir,id));return new Response(b,{headers:{'Content-Type':id.endsWith('.png')?'image/png':id.endsWith('.webp')?'image/webp':'image/jpeg','X-Content-Type-Options':'nosniff','Cache-Control':'public, max-age=31536000, immutable'}})}catch{return new Response('Not found',{status:404})}}
