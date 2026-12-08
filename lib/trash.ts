import 'server-only';
import {readFile,writeFile,mkdir,rename} from 'node:fs/promises';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
export const trashKinds=['work','journal','dealer','user'] as const;
export type TrashKind=typeof trashKinds[number];
export type TrashEntry={kind:TrashKind;id:string;label:string;date:string;actor:string;previousEnabled?:boolean};
const file=path.join(process.cwd(),'.data','trash.json');
export async function readTrash():Promise<Record<string,TrashEntry>>{try{return JSON.parse(await readFile(file,'utf8'))}catch(e){if((e as NodeJS.ErrnoException).code==='ENOENT')return {};throw e}}
export async function saveTrash(items:Record<string,TrashEntry>){await mkdir(path.dirname(file),{recursive:true});const tmp=file+randomUUID();await writeFile(tmp,JSON.stringify(items),{mode:0o600});await rename(tmp,file)}
export async function assertActive(kind:TrashKind,id:string){if((await readTrash())[kind+':'+id])throw Error('此資料已在回收桶，請先還原')}
